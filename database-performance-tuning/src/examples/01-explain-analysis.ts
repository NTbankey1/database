import chalk from 'chalk';
import Database from '../config/database';
import { ExplainFormatter } from '../utils/helpers';

/**
 * Example 1: EXPLAIN Analysis Basics
 * 
 * This example demonstrates how to use EXPLAIN to analyze query execution plans
 * and understand what MySQL is doing behind the scenes.
 */

async function example1_basicExplain() {
  console.log(chalk.bold.blue('\n📚 Example 1: Basic EXPLAIN Usage\n'));

  const db = Database.getInstance();

  // Query WITHOUT appropriate index
  console.log(chalk.yellow('Query: SELECT users by email (NO INDEX):'));
  const query1 = 'SELECT * FROM users WHERE email = ?';

  const explain1 = await db.execute<any[]>(`EXPLAIN ${query1}`, ['test@example.com']);
  ExplainFormatter.formatTable(explain1);

  console.log(chalk.gray('Notice: type=ALL means FULL TABLE SCAN - very slow for large tables!\n'));
}

async function example2_withIndex() {
  console.log(chalk.bold.blue('\n📚 Example 2: Query with Index\n'));

  const db = Database.getInstance();

  // First, create an index on email
  console.log(chalk.green('Creating index on email column...'));
  await db.execute('CREATE INDEX idx_users_email ON users(email)');

  // Now run EXPLAIN again
  console.log(chalk.yellow('\nQuery: SELECT users by email (WITH INDEX):'));
  const query = 'SELECT * FROM users WHERE email = ?';

  const explain = await db.execute<any[]>(`EXPLAIN ${query}`, ['test@example.com']);
  ExplainFormatter.formatTable(explain);

  console.log(chalk.gray('Notice: Now using index! Much faster lookup.\n'));
}

async function example3_compareTypes() {
  console.log(chalk.bold.blue('\n📚 Example 3: Understanding EXPLAIN Type Column\n'));

  const db = Database.getInstance();

  // Different types of index access
  const examples = [
    {
      label: 'PRIMARY KEY lookup (type=const)',
      query: 'EXPLAIN SELECT * FROM users WHERE id = 1',
    },
    {
      label: 'Index lookup (type=ref)',
      query: 'EXPLAIN SELECT * FROM users WHERE email = "test@example.com"',
    },
    {
      label: 'Range scan (type=range)',
      query: 'EXPLAIN SELECT * FROM users WHERE id BETWEEN 1 AND 100',
    },
    {
      label: 'Full scan (type=ALL)',
      query: 'EXPLAIN SELECT * FROM users WHERE first_name = "John"',
    },
  ];

  for (const example of examples) {
    console.log(chalk.yellow(`\n${example.label}:`));
    const result = await db.execute<any[]>(example.query);
    ExplainFormatter.formatTable(result);
  }
}

async function example4_joinAnalysis() {
  console.log(chalk.bold.blue('\n📚 Example 4: Analyzing JOIN Performance\n'));

  const db = Database.getInstance();

  console.log(chalk.yellow('Query: Users with their posts (JOIN without index on foreign key):'));
  const query = `
    SELECT u.id, u.username, COUNT(p.id) as post_count
    FROM users u
    LEFT JOIN posts p ON u.id = p.user_id
    GROUP BY u.id
    LIMIT 10
  `;

  const explain = await db.execute<any[]>(`EXPLAIN ${query}`);
  ExplainFormatter.formatTable(explain);

  console.log(chalk.gray('\nNotice: Check if JOIN is using indexes efficiently\n'));
}

async function example5_orderByAnalysis() {
  console.log(chalk.bold.blue('\n📚 Example 5: ORDER BY Performance\n'));

  const db = Database.getInstance();

  console.log(chalk.yellow('Query: ORDER BY without index:'));
  const query = 'SELECT * FROM posts ORDER BY created_at DESC LIMIT 10';

  const explain = await db.execute<any[]>(`EXPLAIN ${query}`);
  ExplainFormatter.formatTable(explain);

  console.log(chalk.gray('Notice: "Using filesort" means MySQL has to sort results in memory - expensive!\n'));

  // Add index and compare
  console.log(chalk.green('Creating index on created_at...'));
  await db.execute('CREATE INDEX idx_posts_created_at ON posts(created_at)');

  console.log(chalk.yellow('\nQuery: ORDER BY with index:'));
  const explain2 = await db.execute<any[]>(`EXPLAIN ${query}`);
  ExplainFormatter.formatTable(explain2);

  console.log(chalk.gray('Notice: No more "Using filesort" - much faster!\n'));
}

async function example6_compositeIndex() {
  console.log(chalk.bold.blue('\n📚 Example 6: Composite Index Analysis\n'));

  const db = Database.getInstance();

  console.log(chalk.yellow('Query: Filter by user_id AND published:'));
  const query = 'SELECT * FROM posts WHERE user_id = 1 AND published = TRUE';

  // Without composite index
  console.log(chalk.gray('\nWithout composite index:'));
  const explain1 = await db.execute<any[]>(`EXPLAIN ${query}`);
  ExplainFormatter.formatTable(explain1);

  // Create composite index
  console.log(chalk.green('\nCreating composite index (user_id, published)...'));
  await db.execute('CREATE INDEX idx_posts_user_published ON posts(user_id, published)');

  // With composite index
  console.log(chalk.yellow('\nWith composite index:'));
  const explain2 = await db.execute<any[]>(`EXPLAIN ${query}`);
  ExplainFormatter.formatTable(explain2);

  console.log(chalk.gray('\nComposite indexes are powerful for queries filtering on multiple columns!\n'));
}

async function example7_coveringIndex() {
  console.log(chalk.bold.blue('\n📚 Example 7: Covering Index (Using index)\n'));

  const db = Database.getInstance();

  // Create a covering index that includes all columns needed
  console.log(chalk.green('Creating covering index (user_id, title, created_at)...'));
  await db.execute('CREATE INDEX idx_posts_covering ON posts(user_id, title, created_at)');

  console.log(chalk.yellow('\nQuery: Select only indexed columns:'));
  const query = 'SELECT user_id, title, created_at FROM posts WHERE user_id = 1';

  const explain = await db.execute<any[]>(`EXPLAIN ${query}`);
  ExplainFormatter.formatTable(explain);

  console.log(chalk.gray('Notice: "Using index" - MySQL can answer query using only the index!\n'));
}

// Main execution
export async function runExplainExamples() {
  const db = Database.getInstance();

  try {
    // Connect to database
    await db.testConnection();

    console.log(chalk.bold.cyan('\n🎯 EXPLAIN Analysis Examples\n'));
    console.log(chalk.gray('These examples demonstrate how to use EXPLAIN to understand'));
    console.log(chalk.gray('and optimize MySQL query performance.\n'));

    // Run examples sequentially
    await example1_basicExplain();
    await example2_withIndex();
    await example3_compareTypes();
    await example4_joinAnalysis();
    await example5_orderByAnalysis();
    await example6_compositeIndex();
    await example7_coveringIndex();

    console.log(chalk.bold.green('\n✅ All EXPLAIN examples completed!\n'));
    console.log(chalk.bold.yellow('Key Takeaways:'));
    console.log(chalk.white('  1. Always check EXPLAIN for slow queries'));
    console.log(chalk.white('  2. Avoid "type=ALL" (full table scan)'));
    console.log(chalk.white('  3. Look for "Using index" in Extra column'));
    console.log(chalk.white('  4. Minimize rows examined'));
    console.log(chalk.white('  5. Avoid "Using filesort" and "Using temporary"\n'));

  } catch (error) {
    console.error(chalk.red('Error:', error));
  } finally {
    await db.close();
  }
}

// Run if executed directly
if (require.main === module) {
  runExplainExamples();
}
