import chalk from 'chalk';
import Table from 'cli-table3';
import Database from '../config/database';
import { PerformanceTimer, displayComparison } from '../utils/helpers';

/**
 * Benchmark Suite: Run All Optimizations
 *
 * Chạy: npm run benchmark
 *
 * So sánh 4 nhóm kỹ thuật tối ưu trên dataset lớn:
 *   1. Index vs Full Table Scan
 *   2. N+1 queries vs single JOIN
 *   3. OFFSET pagination vs cursor (keyset) pagination
 *   4. SELECT * vs chọn đúng cột cần dùng
 */

interface UserRow {
  id: number;
  username: string;
  email: string;
}

interface PostRow {
  id: number;
  user_id: number;
  title: string;
}

interface PostWithAuthor extends PostRow {
  author_username: string;
  author_email: string;
}

interface BenchmarkOutcome {
  category: string;
  baseline: string;
  baselineMs: number;
  optimized: string;
  optimizedMs: number;
  speedup: number;
}

const outcomes: BenchmarkOutcome[] = [];

function recordOutcome(
  category: string,
  baseline: string,
  baselineMs: number,
  optimized: string,
  optimizedMs: number
): void {
  displayComparison(baseline, baselineMs, optimized, optimizedMs);

  const speedup = optimizedMs > 0 ? baselineMs / optimizedMs : 0;
  outcomes.push({
    category,
    baseline,
    baselineMs,
    optimized,
    optimizedMs,
    speedup,
  });

  if (speedup >= 1) {
    console.log(
      chalk.green.bold(
        `✨ ${category}: ${speedup.toFixed(2)}x faster (${baselineMs.toFixed(2)}ms -> ${optimizedMs.toFixed(2)}ms)\n`
      )
    );
  } else {
    console.log(
      chalk.yellow(
        `⚠️  ${category}: optimization is slower on this dataset (${speedup.toFixed(2)}x)\n`
      )
    );
  }
}

/**
 * 1. Index vs Full Table Scan
 *
 * Query users by email WITHOUT an index, then add the index and repeat.
 * The temporary benchmark index is always dropped afterwards.
 */
async function benchmarkIndexVsTableScan(db: Database): Promise<void> {
  console.log(chalk.bold.magenta('\n🔎 Benchmark 1: Index vs Full Table Scan\n'));

  const indexName = 'idx_bench_users_email';

  const indexExists = async (): Promise<boolean> => {
    const rows = await db.execute<any[]>(
      `SELECT 1
         FROM information_schema.statistics
        WHERE table_schema = DATABASE()
          AND table_name = 'users'
          AND index_name = ?
        LIMIT 1`,
      [indexName]
    );
    return rows.length > 0;
  };

  // Pick an email from somewhere in the middle of the table
  const [sample] = await db.execute<UserRow[]>(
    'SELECT email FROM users ORDER BY id LIMIT 1 OFFSET 50000'
  );

  if (!sample) {
    console.log(chalk.yellow('Not enough users to benchmark (need > 50,000 rows). Skipping.\n'));
    return;
  }

  const query = 'SELECT id, username, email FROM users WHERE email = ?';

  try {
    if (await indexExists()) {
      await db.execute(`DROP INDEX ${indexName} ON users`);
    }

    const withoutIndex = await PerformanceTimer.measure('Users search WITHOUT index', () =>
      db.execute<UserRow[]>(query, [sample.email])
    );

    await db.execute(`CREATE INDEX ${indexName} ON users(email)`);

    const withIndex = await PerformanceTimer.measure('Users search WITH index', () =>
      db.execute<UserRow[]>(query, [sample.email])
    );

    recordOutcome(
      'Index vs Table Scan',
      'Full table scan',
      withoutIndex.duration,
      'Index lookup',
      withIndex.duration
    );
  } finally {
    if (await indexExists()) {
      await db.execute(`DROP INDEX ${indexName} ON users`);
    }
  }
}

/**
 * 2. N+1 Queries vs Single JOIN
 *
 * Fetch 100 posts with their author: one query per post (N+1)
 * versus a single INNER JOIN.
 */
async function benchmarkN1VsJoin(db: Database): Promise<void> {
  console.log(chalk.bold.magenta('\n🔗 Benchmark 2: N+1 Queries vs Single JOIN\n'));

  const n1 = await PerformanceTimer.measure('N+1 pattern (101 queries)', async () => {
    const posts = await db.execute<PostRow[]>('SELECT * FROM posts LIMIT 100');
    const postsWithAuthors: PostWithAuthor[] = [];

    for (const post of posts) {
      const [author] = await db.execute<UserRow[]>(
        'SELECT username, email FROM users WHERE id = ?',
        [post.user_id]
      );
      postsWithAuthors.push({
        ...post,
        author_username: author?.username ?? '',
        author_email: author?.email ?? '',
      });
    }

    return postsWithAuthors;
  });

  const joined = await PerformanceTimer.measure('Single JOIN query', () =>
    db.execute<PostWithAuthor[]>(
      `SELECT p.*, u.username AS author_username, u.email AS author_email
         FROM posts p
         INNER JOIN users u ON p.user_id = u.id
        LIMIT 100`
    )
  );

  recordOutcome('N+1 vs JOIN', 'N+1 queries', n1.duration, 'Single JOIN', joined.duration);
}

/**
 * 3. OFFSET Pagination vs Cursor Pagination
 *
 * Deep OFFSET requires MySQL to scan and discard every skipped row.
 * Keyset pagination uses WHERE id > cursor, which is constant time.
 */
async function benchmarkOffsetVsCursor(db: Database): Promise<void> {
  console.log(chalk.bold.magenta('\n📄 Benchmark 3: OFFSET vs Cursor Pagination\n'));

  const deepOffset = 99990;

  const [cursorRow] = await db.execute<{ id: number }[]>(
    'SELECT id FROM posts ORDER BY id LIMIT 1 OFFSET ?',
    [deepOffset]
  );

  if (!cursorRow) {
    console.log(chalk.yellow('Not enough posts to benchmark deep pagination. Skipping.\n'));
    return;
  }

  const offset = await PerformanceTimer.measure('OFFSET 99990', () =>
    db.execute<PostRow[]>(
      'SELECT id, title FROM posts ORDER BY id LIMIT 10 OFFSET ?',
      [deepOffset]
    )
  );

  const cursor = await PerformanceTimer.measure('Cursor WHERE id > ?', () =>
    db.execute<PostRow[]>(
      'SELECT id, title FROM posts WHERE id > ? ORDER BY id LIMIT 10',
      [cursorRow.id]
    )
  );

  recordOutcome(
    'OFFSET vs Cursor',
    'OFFSET 99990',
    offset.duration,
    'Cursor pagination',
    cursor.duration
  );
}

/**
 * 4. Query Rewriting: SELECT * vs Selecting Only Needed Columns
 *
 * Reading unnecessary columns wastes network bandwidth and memory,
 * and prevents MySQL from using a covering index.
 */
async function benchmarkSelectStar(db: Database): Promise<void> {
  console.log(chalk.bold.magenta('\n✂️  Benchmark 4: SELECT * vs Needed Columns\n'));

  const selectStar = await PerformanceTimer.measure('SELECT * (1000 rows)', () =>
    db.execute<PostRow[]>('SELECT * FROM posts LIMIT 1000')
  );

  const selectColumns = await PerformanceTimer.measure('SELECT id, title, user_id', () =>
    db.execute<PostRow[]>('SELECT id, title, user_id FROM posts LIMIT 1000')
  );

  recordOutcome(
    'Query Rewriting',
    'SELECT *',
    selectStar.duration,
    'Needed columns only',
    selectColumns.duration
  );
}

function printSummary(): void {
  console.log(chalk.bold.cyan('\n╔══════════════════════════════════════════════════════╗'));
  console.log(chalk.bold.cyan('║                📊 Benchmark Summary                  ║'));
  console.log(chalk.bold.cyan('╚══════════════════════════════════════════════════════╝\n'));

  if (outcomes.length === 0) {
    console.log(chalk.yellow('No benchmarks were run.\n'));
    return;
  }

  const table = new Table({
    head: [
      chalk.cyan('Category'),
      chalk.cyan('Baseline (ms)'),
      chalk.cyan('Optimized (ms)'),
      chalk.cyan('Speedup'),
    ],
    colWidths: [24, 16, 16, 12],
  });

  for (const outcome of outcomes) {
    table.push([
      outcome.category,
      outcome.baselineMs.toFixed(2),
      outcome.optimizedMs.toFixed(2),
      `${outcome.speedup.toFixed(2)}x`,
    ]);
  }

  console.log(table.toString());
  console.log(
    chalk.gray(
      '\nLưu ý: thời gian phụ thuộc phần cứng, cache và trạng thái dữ liệu — ' +
        'xu hướng tỷ lệ mới là điều quan trọng.\n'
    )
  );
}

async function main(): Promise<void> {
  const db = Database.getInstance();

  try {
    const connected = await db.testConnection();
    if (!connected) {
      console.log(chalk.red('\n❌ Cannot run benchmarks without a database connection.\n'));
      process.exitCode = 1;
      return;
    }

    const [userCount] = await db.execute<{ count: number }[]>(
      'SELECT COUNT(*) AS count FROM users'
    );
    const [postCount] = await db.execute<{ count: number }[]>(
      'SELECT COUNT(*) AS count FROM posts'
    );

    if (!userCount?.count || !postCount?.count) {
      console.log(chalk.yellow('\n⚠️  Database is empty! Run the seed script first:\n'));
      console.log(chalk.cyan('  npm run seed\n'));
      return;
    }

    console.log(chalk.green(`\n✅ Dataset: ${userCount.count.toLocaleString()} users, ` +
      `${postCount.count.toLocaleString()} posts`));

    await benchmarkIndexVsTableScan(db);
    await benchmarkN1VsJoin(db);
    await benchmarkOffsetVsCursor(db);
    await benchmarkSelectStar(db);

    printSummary();
  } catch (error) {
    console.error(chalk.red('\n❌ Benchmark failed:', error));
    process.exitCode = 1;
  } finally {
    await db.close();
  }
}

main();
