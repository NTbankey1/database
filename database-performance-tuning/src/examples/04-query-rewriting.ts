import chalk from 'chalk';
import Database from '../config/database';
import { ExplainFormatter, PerformanceTimer, displayComparison } from '../utils/helpers';

/**
 * Example 4: Query Rewriting for Better Performance
 * 
 * Learn how to rewrite inefficient queries for better performance
 */

async function example1_avoidSelectStar() {
  console.log(chalk.bold.blue('\n📚 Example 1: Avoid SELECT *\n'));

  const db = Database.getInstance();

  console.log(chalk.red('❌ BAD: SELECT * loads unnecessary data\n'));

  const { duration: time1 } = await PerformanceTimer.measure(
    'SELECT *',
    () => db.execute('SELECT * FROM posts LIMIT 1000')
  );

  console.log(chalk.green('\n✅ GOOD: Select only needed columns\n'));

  const { duration: time2 } = await PerformanceTimer.measure(
    'SELECT specific columns',
    () => db.execute('SELECT id, title, user_id FROM posts LIMIT 1000')
  );

  displayComparison('SELECT *', time1, 'SELECT specific columns', time2);

  console.log(chalk.gray('Benefits:'));
  console.log(chalk.white('  • Less data transferred over network'));
  console.log(chalk.white('  • Less memory used'));
  console.log(chalk.white('  • Can use covering indexes\n'));
}

async function example2_useExists() {
  console.log(chalk.bold.blue('\n📚 Example 2: Use EXISTS instead of COUNT\n'));

  const db = Database.getInstance();

  console.log(chalk.red('❌ BAD: Using COUNT to check existence\n'));

  const query1 = `
    SELECT COUNT(*) as count
    FROM posts
    WHERE user_id = 1 AND published = TRUE
  `;

  const { duration: time1 } = await PerformanceTimer.measure(
    'COUNT(*)',
    () => db.execute(query1)
  );

  console.log(chalk.green('\n✅ GOOD: Using EXISTS (stops after first match)\n'));

  const query2 = `
    SELECT EXISTS(
      SELECT 1
      FROM posts
      WHERE user_id = 1 AND published = TRUE
    ) as has_posts
  `;

  const { duration: time2 } = await PerformanceTimer.measure(
    'EXISTS',
    () => db.execute(query2)
  );

  displayComparison('COUNT(*)', time1, 'EXISTS', time2);

  console.log(chalk.gray('EXISTS stops after finding first matching row!\n'));
}

async function example3_avoidOrOptimize() {
  console.log(chalk.bold.blue('\n📚 Example 3: Optimize OR Conditions\n'));

  const db = Database.getInstance();

  console.log(chalk.red('❌ BAD: OR can prevent index usage\n'));

  const query1 = 'SELECT * FROM posts WHERE user_id = 1 OR user_id = 2 OR user_id = 3';

  const explain1 = await db.execute<any[]>(`EXPLAIN ${query1}`);
  ExplainFormatter.formatTable(explain1);

  console.log(chalk.green('\n✅ GOOD: Use IN clause instead\n'));

  const query2 = 'SELECT * FROM posts WHERE user_id IN (1, 2, 3)';

  const explain2 = await db.execute<any[]>(`EXPLAIN ${query2}`);
  ExplainFormatter.formatTable(explain2);

  console.log(chalk.gray('IN clause is more efficient and cleaner!\n'));
}

async function example4_avoidFunctionsOnIndexedColumns() {
  console.log(chalk.bold.blue('\n📚 Example 4: Avoid Functions on Indexed Columns\n'));

  const db = Database.getInstance();

  // Create index on created_at
  await db.execute('CREATE INDEX idx_posts_created_at ON posts(created_at)');

  console.log(chalk.red('❌ BAD: Function on indexed column prevents index usage\n'));

  const query1 = `SELECT * FROM posts WHERE YEAR(created_at) = 2024`;

  const explain1 = await db.execute<any[]>(`EXPLAIN ${query1}`);
  ExplainFormatter.formatTable(explain1);

  console.log(chalk.green('\n✅ GOOD: Rewrite to use range comparison\n'));

  const query2 = `SELECT * FROM posts WHERE created_at >= '2024-01-01' AND created_at < '2025-01-01'`;

  const explain2 = await db.execute<any[]>(`EXPLAIN ${query2}`);
  ExplainFormatter.formatTable(explain2);

  console.log(chalk.gray('Now the index can be used!\n'));
}

async function example5_avoidLeadingWildcard() {
  console.log(chalk.bold.blue('\n📚 Example 5: LIKE Patterns and Index Usage\n'));

  const db = Database.getInstance();

  // Create index on title
  await db.execute('CREATE INDEX idx_posts_title ON posts(title)');

  console.log(chalk.red('❌ BAD: Leading wildcard prevents index usage\n'));

  const query1 = `SELECT * FROM posts WHERE title LIKE '%database%'`;

  const explain1 = await db.execute<any[]>(`EXPLAIN ${query1}`);
  ExplainFormatter.formatTable(explain1);

  console.log(chalk.green('\n✅ GOOD: Wildcard at end can use index\n'));

  const query2 = `SELECT * FROM posts WHERE title LIKE 'database%'`;

  const explain2 = await db.execute<any[]>(`EXPLAIN ${query2}`);
  ExplainFormatter.formatTable(explain2);

  console.log(chalk.gray('For full-text search, consider MySQL FULLTEXT indexes!\n'));
}

async function example6_limitEarly() {
  console.log(chalk.bold.blue('\n📚 Example 6: Apply LIMIT Early\n'));

  const db = Database.getInstance();

  console.log(chalk.red('❌ BAD: LIMIT after expensive operations\n'));

  const query1 = `
    SELECT DISTINCT u.username, u.email
    FROM users u
    JOIN posts p ON u.id = p.user_id
    ORDER BY p.created_at DESC
    LIMIT 10
  `;

  const { duration: time1 } = await PerformanceTimer.measure(
    'LIMIT after JOIN and DISTINCT',
    () => db.execute(query1)
  );

  console.log(chalk.green('\n✅ GOOD: Use subquery to limit early\n'));

  const query2 = `
    SELECT DISTINCT u.username, u.email
    FROM users u
    JOIN (
      SELECT user_id, created_at
      FROM posts
      ORDER BY created_at DESC
      LIMIT 100
    ) p ON u.id = p.user_id
    LIMIT 10
  `;

  const { duration: time2 } = await PerformanceTimer.measure(
    'LIMIT in subquery',
    () => db.execute(query2)
  );

  displayComparison('LIMIT late', time1, 'LIMIT early', time2);
}

async function example7_unionVsUnionAll() {
  console.log(chalk.bold.blue('\n📚 Example 7: UNION vs UNION ALL\n'));

  const db = Database.getInstance();

  console.log(chalk.yellow('⚠️  UNION removes duplicates (expensive)\n'));

  const query1 = `
    SELECT id, title FROM posts WHERE category = 'tech'
    UNION
    SELECT id, title FROM posts WHERE published = TRUE
  `;

  const { duration: time1 } = await PerformanceTimer.measure(
    'UNION',
    () => db.execute(query1)
  );

  console.log(chalk.green('\n✅ UNION ALL (if duplicates are OK)\n'));

  const query2 = `
    SELECT id, title FROM posts WHERE category = 'tech'
    UNION ALL
    SELECT id, title FROM posts WHERE published = TRUE
  `;

  const { duration: time2 } = await PerformanceTimer.measure(
    'UNION ALL',
    () => db.execute(query2)
  );

  displayComparison('UNION', time1, 'UNION ALL', time2);

  console.log(chalk.gray('Use UNION ALL if you don\'t need deduplication!\n'));
}

async function example8_breakComplexQueries() {
  console.log(chalk.bold.blue('\n📚 Example 8: Break Complex Queries into Simple Ones\n'));

  const db = Database.getInstance();

  console.log(chalk.gray('Sometimes, multiple simple queries are faster than one complex query\n'));

  console.log(chalk.yellow('Complex query with multiple JOINs and aggregations:'));

  const complexQuery = `
    SELECT 
      u.id,
      u.username,
      COUNT(DISTINCT p.id) as post_count,
      COUNT(DISTINCT c.id) as comment_count,
      AVG(p.view_count) as avg_views
    FROM users u
    LEFT JOIN posts p ON u.id = p.user_id
    LEFT JOIN comments c ON u.id = c.user_id
    GROUP BY u.id
    LIMIT 10
  `;

  const { duration: time1 } = await PerformanceTimer.measure(
    'Complex query',
    () => db.execute(complexQuery)
  );

  console.log(chalk.green('\nSimpler approach with separate queries:'));

  const { duration: time2 } = await PerformanceTimer.measure(
    'Simple queries',
    async () => {
      // Get users
      const users = await db.execute('SELECT id, username FROM users LIMIT 10');
      const userIds = (users as any[]).map((u: any) => u.id);

      // Get post counts
      await db.execute(
        `SELECT user_id, COUNT(*) as count FROM posts WHERE user_id IN (${userIds.join(',')}) GROUP BY user_id`
      );

      // Get comment counts
      await db.execute(
        `SELECT user_id, COUNT(*) as count FROM comments WHERE user_id IN (${userIds.join(',')}) GROUP BY user_id`
      );

      // Get avg views
      await db.execute(
        `SELECT user_id, AVG(view_count) as avg FROM posts WHERE user_id IN (${userIds.join(',')}) GROUP BY user_id`
      );
    }
  );

  console.log(chalk.gray('\nSometimes simpler is better - easier to optimize and cache!\n'));
}

// Main execution
export async function runQueryRewriting() {
  const db = Database.getInstance();

  try {
    await db.testConnection();

    console.log(chalk.bold.cyan('\n🎯 Query Rewriting for Better Performance\n'));
    console.log(chalk.gray('Learn how to transform inefficient queries into fast ones!\n'));

    await example1_avoidSelectStar();
    await example2_useExists();
    await example3_avoidOrOptimize();
    await example4_avoidFunctionsOnIndexedColumns();
    await example5_avoidLeadingWildcard();
    await example6_limitEarly();
    await example7_unionVsUnionAll();
    await example8_breakComplexQueries();

    console.log(chalk.bold.green('\n✅ All query rewriting examples completed!\n'));
    console.log(chalk.bold.yellow('Quick Reference:'));
    console.log(chalk.white('  ❌ SELECT * → ✅ SELECT specific columns'));
    console.log(chalk.white('  ❌ COUNT(*) for existence → ✅ EXISTS'));
    console.log(chalk.white('  ❌ Multiple ORs → ✅ IN clause'));
    console.log(chalk.white('  ❌ Function on indexed column → ✅ Range query'));
    console.log(chalk.white('  ❌ LIKE \'%term%\' → ✅ LIKE \'term%\' or FULLTEXT'));
    console.log(chalk.white('  ❌ UNION → ✅ UNION ALL (when possible)'));
    console.log(chalk.white('  💡 Apply LIMIT as early as possible'));
    console.log(chalk.white('  💡 Break complex queries into simpler ones\n'));

  } catch (error) {
    console.error(chalk.red('Error:', error));
  } finally {
    await db.close();
  }
}

if (require.main === module) {
  runQueryRewriting();
}
