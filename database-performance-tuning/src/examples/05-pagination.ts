import chalk from 'chalk';
import Database from '../config/database';
import { PerformanceTimer, displayComparison } from '../utils/helpers';

/**
 * Example 5: Pagination Strategies
 * 
 * Different ways to paginate large datasets efficiently
 */

interface Post {
  id: number;
  title: string;
  created_at: Date;
}

async function example1_offsetPagination() {
  console.log(chalk.bold.blue('\n📚 Example 1: OFFSET/LIMIT Pagination (Traditional)\n'));

  const db = Database.getInstance();

  console.log(chalk.yellow('Getting page 1 (offset 0):'));
  const { duration: time1 } = await PerformanceTimer.measure(
    'Page 1',
    () => db.execute('SELECT * FROM posts ORDER BY id LIMIT 10 OFFSET 0')
  );

  console.log(chalk.yellow('\nGetting page 100 (offset 990):'));
  const { duration: time2 } = await PerformanceTimer.measure(
    'Page 100',
    () => db.execute('SELECT * FROM posts ORDER BY id LIMIT 10 OFFSET 990')
  );

  console.log(chalk.yellow('\nGetting page 10000 (offset 99990):'));
  const { duration: time3 } = await PerformanceTimer.measure(
    'Page 10000',
    () => db.execute('SELECT * FROM posts ORDER BY id LIMIT 10 OFFSET 99990')
  );

  console.log(chalk.red('\n⚠️  Problem: OFFSET gets slower with larger offsets!'));
  console.log(chalk.gray('   MySQL has to scan and skip all previous rows\n'));
}

async function example2_cursorPagination() {
  console.log(chalk.bold.blue('\n📚 Example 2: Cursor-Based Pagination (Keyset)\n'));

  const db = Database.getInstance();

  console.log(chalk.green('✅ Cursor pagination using WHERE clause:\n'));

  // First page
  console.log(chalk.yellow('First page:'));
  const { result: page1, duration: time1 } = await PerformanceTimer.measure<Post[]>(
    'First page',
    () => db.execute<Post[]>('SELECT * FROM posts ORDER BY id LIMIT 10')
  );

  const lastId = page1[page1.length - 1]?.id || 0;

  // Next page (using cursor)
  console.log(chalk.yellow(`\nSecond page (cursor: ${lastId}):`));
  const { result: page2, duration: time2 } = await PerformanceTimer.measure<Post[]>(
    'Second page',
    () => db.execute<Post[]>('SELECT * FROM posts WHERE id > ? ORDER BY id LIMIT 10', [lastId])
  );

  // Jump far ahead (still fast!)
  console.log(chalk.yellow('\nJump to ID 100000 (still fast):'));
  const { duration: time3 } = await PerformanceTimer.measure(
    'Jump ahead',
    () => db.execute<Post[]>('SELECT * FROM posts WHERE id > 100000 ORDER BY id LIMIT 10')
  );

  console.log(chalk.green('\n✅ Cursor pagination is consistently fast!'));
  console.log(chalk.gray('   Uses index, no matter how far you paginate\n'));
}

async function example3_comparison() {
  console.log(chalk.bold.blue('\n📚 Example 3: Performance Comparison\n'));

  const db = Database.getInstance();

  // OFFSET approach - deep pagination
  const { duration: offsetTime } = await PerformanceTimer.measure(
    'OFFSET 50000 LIMIT 10',
    () => db.execute('SELECT * FROM posts ORDER BY id LIMIT 10 OFFSET 50000')
  );

  // Cursor approach - equivalent page
  const { duration: cursorTime } = await PerformanceTimer.measure(
    'WHERE id > 50000 LIMIT 10',
    () => db.execute('SELECT * FROM posts WHERE id > 50000 ORDER BY id LIMIT 10')
  );

  displayComparison('OFFSET pagination', offsetTime, 'Cursor pagination', cursorTime);
}

async function example4_multiColumnCursor() {
  console.log(chalk.bold.blue('\n📚 Example 4: Multi-Column Cursor Pagination\n'));

  const db = Database.getInstance();

  console.log(chalk.gray('When sorting by multiple columns (e.g., created_at, id):\n'));

  // Create index for this
  await db.execute('CREATE INDEX idx_posts_created_id ON posts(created_at DESC, id DESC)');

  // First page
  console.log(chalk.yellow('First page (ORDER BY created_at DESC, id DESC):'));
  const { result: page1 } = await PerformanceTimer.measure<Post[]>(
    'First page',
    () => db.execute<Post[]>('SELECT * FROM posts ORDER BY created_at DESC, id DESC LIMIT 10')
  );

  const lastPost = page1[page1.length - 1];

  if (lastPost) {
    // Next page - need to handle both columns
    console.log(chalk.yellow('\nNext page (cursor-based):'));
    const query = `
      SELECT * FROM posts
      WHERE (created_at < ? OR (created_at = ? AND id < ?))
      ORDER BY created_at DESC, id DESC
      LIMIT 10
    `;

    await PerformanceTimer.measure(
      'Next page',
      () => db.execute(query, [lastPost.created_at, lastPost.created_at, lastPost.id])
    );

    console.log(chalk.gray('\nMulti-column cursors are more complex but still efficient!\n'));
  }
}

async function example5_seekMethod() {
  console.log(chalk.bold.blue('\n📚 Example 5: Seek Method (Range-Based)\n'));

  const db = Database.getInstance();

  console.log(chalk.gray('Alternative: Use ranges instead of cursors\n'));

  // Define page size
  const pageSize = 100;
  const pageNumber = 500;

  const startId = (pageNumber - 1) * pageSize + 1;
  const endId = startId + pageSize - 1;

  console.log(chalk.yellow(`Getting page ${pageNumber} (IDs ${startId}-${endId}):`));
  const query = 'SELECT * FROM posts WHERE id BETWEEN ? AND ? ORDER BY id';

  await PerformanceTimer.measure(
    'Seek method',
    () => db.execute(query, [startId, endId])
  );

  console.log(chalk.gray('\nWorks well when IDs are sequential\n'));
}

async function example6_infiniteScroll() {
  console.log(chalk.bold.blue('\n📚 Example 6: Infinite Scroll Pattern\n'));

  const db = Database.getInstance();

  console.log(chalk.gray('Perfect for mobile apps and social media feeds\n'));

  let cursor = 0;
  const pages = [];

  console.log(chalk.yellow('Loading pages for infinite scroll:'));

  for (let i = 0; i < 3; i++) {
    const { result } = await PerformanceTimer.measure<Post[]>(
      `Load ${i + 1}`,
      () => db.execute<Post[]>(
        'SELECT * FROM posts WHERE id > ? ORDER BY id LIMIT 20',
        [cursor]
      )
    );

    pages.push(result);

    if (result.length > 0) {
      cursor = result[result.length - 1].id;
      console.log(chalk.gray(`  Next cursor: ${cursor}`));
    }
  }

  console.log(chalk.green(`\n✅ Loaded ${pages.length} pages smoothly`));
  console.log(chalk.gray('Cursor pagination is ideal for infinite scroll!\n'));
}

async function example7_countingProblem() {
  console.log(chalk.bold.blue('\n📚 Example 7: The Total Count Problem\n'));

  const db = Database.getInstance();

  console.log(chalk.red('❌ Expensive: COUNT(*) on large tables\n'));

  const { duration: countTime } = await PerformanceTimer.measure(
    'SELECT COUNT(*)',
    () => db.execute('SELECT COUNT(*) as total FROM posts')
  );

  console.log(chalk.yellow('\n💡 Solutions:'));
  console.log(chalk.white('  1. Cache the count'));
  console.log(chalk.white('  2. Show "100+ results" instead of exact count'));
  console.log(chalk.white('  3. Update count periodically in background'));
  console.log(chalk.white('  4. For cursor pagination, you don\'t need total count!\n'));

  console.log(chalk.green('✅ Better: Estimated count (fast but approximate)\n'));

  const query = `
    EXPLAIN SELECT * FROM posts
  `;

  const [explain] = await db.execute<any[]>(query);
  console.log(chalk.gray(`Estimated rows: ~${explain.rows || 0} (from EXPLAIN)`));
  console.log(chalk.gray('This is instant, though not exact\n'));
}

async function example8_bestPractices() {
  console.log(chalk.bold.blue('\n📚 Example 8: Pagination Best Practices Summary\n'));

  console.log(chalk.bold.yellow('When to use each method:\n'));

  console.log(chalk.white('📱 Cursor Pagination (Recommended):'));
  console.log(chalk.green('  ✅ Infinite scroll (mobile apps, feeds)'));
  console.log(chalk.green('  ✅ Large datasets'));
  console.log(chalk.green('  ✅ Real-time data (insertions don\'t affect pages)'));
  console.log(chalk.green('  ✅ Consistent performance'));
  console.log(chalk.red('  ❌ Cannot jump to specific page'));
  console.log(chalk.red('  ❌ Cannot count total pages\n'));

  console.log(chalk.white('📄 OFFSET Pagination:'));
  console.log(chalk.green('  ✅ Small datasets (\u003c 10,000 rows)'));
  console.log(chalk.green('  ✅ Need to jump to specific page'));
  console.log(chalk.green('  ✅ Need total page count'));
  console.log(chalk.red('  ❌ Slow for large offsets'));
  console.log(chalk.red('  ❌ Inconsistent if data changes\n'));

  console.log(chalk.white('🎯 Seek Method:'));
  console.log(chalk.green('  ✅ Sequential IDs'));
  console.log(chalk.green('  ✅ Predictable ranges'));
  console.log(chalk.red('  ❌ Gaps in IDs cause issues\n'));
}

// Main execution
export async function runPaginationExamples() {
  const db = Database.getInstance();

  try {
    await db.testConnection();

    console.log(chalk.bold.cyan('\n🎯 Pagination Strategies\n'));
    console.log(chalk.gray('Learn how to paginate large datasets efficiently!\n'));

    await example1_offsetPagination();
    await example2_cursorPagination();
    await example3_comparison();
    await example4_multiColumnCursor();
    await example5_seekMethod();
    await example6_infiniteScroll();
    await example7_countingProblem();
    await example8_bestPractices();

    console.log(chalk.bold.green('\n✅ All pagination examples completed!\n'));
    console.log(chalk.bold.yellow('Quick Guide:'));
    console.log(chalk.white('  🏆 Best for most cases: Cursor pagination'));
    console.log(chalk.white('  📊 Small datasets (< 10k): OFFSET is OK'));
    console.log(chalk.white('  📱 Infinite scroll: Always use cursor'));
    console.log(chalk.white('  ⚠️  Avoid: OFFSET with large offsets\n'));

  } catch (error) {
    console.error(chalk.red('Error:', error));
  } finally {
    await db.close();
  }
}

if (require.main === module) {
  runPaginationExamples();
}
