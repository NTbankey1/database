import chalk from 'chalk';
import Database from '../config/database';
import { ExplainFormatter, PerformanceTimer, displayComparison } from '../utils/helpers';

/**
 * Example 2: Index Optimization Strategies
 * 
 * This example demonstrates different indexing strategies and their impact on performance
 */

async function example1_singleColumnIndex() {
  console.log(chalk.bold.blue('\n📚 Example 1: Single Column Index\n'));

  const db = Database.getInstance();

  // Measure performance WITHOUT index
  console.log(chalk.yellow('Searching by city WITHOUT index:'));
  const query = 'SELECT * FROM users WHERE city = ? LIMIT 100';

  const { duration: time1 } = await PerformanceTimer.measure(
    'Without index',
    () => db.execute(query, ['New York'])
  );

  // Create index
  console.log(chalk.green('\nCreating index on city column...'));
  await db.execute('CREATE INDEX idx_users_city ON users(city)');

  // Measure performance WITH index
  console.log(chalk.yellow('\nSearching by city WITH index:'));
  const { duration: time2 } = await PerformanceTimer.measure(
    'With index',
    () => db.execute(query, ['New York'])
  );

  displayComparison('Without index', time1, 'With index', time2);
}

async function example2_compositeIndexOrder() {
  console.log(chalk.bold.blue('\n📚 Example 2: Composite Index Column Order Matters!\n'));

  const db = Database.getInstance();

  // Create composite index (city, age)
  console.log(chalk.green('Creating composite index (city, age)...'));
  await db.execute('CREATE INDEX idx_users_city_age ON users(city, age)');

  // Query 1: Uses index efficiently (city first)
  console.log(chalk.yellow('\nQuery 1: WHERE city = ? AND age = ?'));
  const query1 = 'SELECT * FROM users WHERE city = ? AND age = ?';
  const explain1 = await db.execute<any[]>(`EXPLAIN ${query1}`, ['New York', 25]);
  ExplainFormatter.formatTable(explain1);

  // Query 2: Uses index partially (city only)
  console.log(chalk.yellow('\nQuery 2: WHERE city = ? (uses index)'));
  const query2 = 'SELECT * FROM users WHERE city = ?';
  const explain2 = await db.execute<any[]>(`EXPLAIN ${query2}`, ['New York']);
  ExplainFormatter.formatTable(explain2);

  // Query 3: Cannot use index (age only, wrong order)
  console.log(chalk.yellow('\nQuery 3: WHERE age = ? (CANNOT use index efficiently)'));
  const query3 = 'SELECT * FROM users WHERE age = ?';
  const explain3 = await db.execute<any[]>(`EXPLAIN ${query3}`, [25]);
  ExplainFormatter.formatTable(explain3);

  console.log(chalk.bold.yellow('\n💡 Key Lesson:'));
  console.log(chalk.white('   Composite index (A, B) can be used for:'));
  console.log(chalk.green('   ✅ WHERE A = ? AND B = ?'));
  console.log(chalk.green('   ✅ WHERE A = ?'));
  console.log(chalk.red('   ❌ WHERE B = ? (inefficient)\n'));
}

async function example3_selectivityMatters() {
  console.log(chalk.bold.blue('\n📚 Example 3: Index Selectivity\n'));

  const db = Database.getInstance();

  console.log(chalk.gray('Selectivity = number of distinct values / total rows'));
  console.log(chalk.gray('High selectivity (many distinct values) = good for indexing'));
  console.log(chalk.gray('Low selectivity (few distinct values) = not worth indexing\n'));

  // Check selectivity of different columns
  const queries = [
    {
      column: 'id',
      query: 'SELECT COUNT(DISTINCT id) as distinct_count, COUNT(*) as total FROM users',
    },
    {
      column: 'email',
      query: 'SELECT COUNT(DISTINCT email) as distinct_count, COUNT(*) as total FROM users',
    },
    {
      column: 'city',
      query: 'SELECT COUNT(DISTINCT city) as distinct_count, COUNT(*) as total FROM users',
    },
    {
      column: 'country',
      query: 'SELECT COUNT(DISTINCT country) as distinct_count, COUNT(*) as total FROM users',
    },
  ];

  for (const { column, query } of queries) {
    const [result] = await db.execute<any[]>(query);
    const selectivity = (result.distinct_count / result.total * 100).toFixed(2);

    console.log(chalk.yellow(`Column: ${column}`));
    console.log(chalk.white(`  Distinct values: ${result.distinct_count}`));
    console.log(chalk.white(`  Total rows: ${result.total}`));
    console.log(chalk.white(`  Selectivity: ${selectivity}%`));

    if (parseFloat(selectivity) > 50) {
      console.log(chalk.green('  ✅ Good candidate for indexing\n'));
    } else if (parseFloat(selectivity) > 10) {
      console.log(chalk.yellow('  ⚠️  Moderate - consider usage patterns\n'));
    } else {
      console.log(chalk.red('  ❌ Low selectivity - indexing may not help\n'));
    }
  }
}

async function example4_partialIndex() {
  console.log(chalk.bold.blue('\n📚 Example 4: Partial/Filtered Index\n'));

  const db = Database.getInstance();

  console.log(chalk.gray('Partial indexes index only rows matching a condition'));
  console.log(chalk.gray('Useful when you frequently query a subset of data\n'));

  // Create partial index for published posts only
  console.log(chalk.green('Creating index only for published posts...'));
  await db.execute('CREATE INDEX idx_posts_published ON posts(created_at) WHERE published = TRUE');

  console.log(chalk.yellow('\nQuery on published posts (uses partial index):'));
  const query = 'SELECT * FROM posts WHERE published = TRUE ORDER BY created_at DESC LIMIT 10';
  const explain = await db.execute<any[]>(`EXPLAIN ${query}`);
  ExplainFormatter.formatTable(explain);

  console.log(chalk.gray('\nPartial index is smaller and faster to maintain!\n'));
}

async function example5_indexMaintenance() {
  console.log(chalk.bold.blue('\n📚 Example 5: Index Maintenance Costs\n'));

  const db = Database.getInstance();

  console.log(chalk.gray('Indexes speed up reads but slow down writes'));
  console.log(chalk.gray('Every INSERT/UPDATE/DELETE must update all indexes\n'));

  // Measure INSERT performance with different number of indexes
  const measurements = [];

  // No indexes (except primary key)
  console.log(chalk.yellow('Inserting 1000 users with minimal indexes...'));
  const { duration: time1 } = await PerformanceTimer.measure(
    'Insert with 1 index',
    async () => {
      for (let i = 0; i < 1000; i++) {
        await db.execute(
          'INSERT INTO users (email, username, first_name, last_name, age, city, country) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [`test${i}@example.com`, `user${i}`, 'Test', 'User', 25, 'City', 'Country']
        );
      }
    }
  );
  measurements.push({ label: '1 index (PK)', time: time1 });

  // Add more indexes
  console.log(chalk.green('\nAdding indexes on email, city, age...'));
  await db.execute('CREATE INDEX idx_test_email ON users(email)');
  await db.execute('CREATE INDEX idx_test_city ON users(city)');
  await db.execute('CREATE INDEX idx_test_age ON users(age)');

  console.log(chalk.yellow('\nInserting 1000 users with 4 indexes...'));
  const { duration: time2 } = await PerformanceTimer.measure(
    'Insert with 4 indexes',
    async () => {
      for (let i = 1000; i < 2000; i++) {
        await db.execute(
          'INSERT INTO users (email, username, first_name, last_name, age, city, country) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [`test${i}@example.com`, `user${i}`, 'Test', 'User', 25, 'City', 'Country']
        );
      }
    }
  );
  measurements.push({ label: '4 indexes', time: time2 });

  console.log(chalk.bold.yellow('\n⚠️  Impact of Indexes on Write Performance:'));
  measurements.forEach(m => {
    console.log(chalk.white(`  ${m.label}: ${m.time.toFixed(2)}ms`));
  });
  const slowdown = ((time2 - time1) / time1 * 100).toFixed(1);
  console.log(chalk.red(`\n  ${slowdown}% slower with more indexes!`));
  console.log(chalk.gray('\n  Balance reads vs writes when adding indexes\n'));
}

async function example6_unusedIndexes() {
  console.log(chalk.bold.blue('\n📚 Example 6: Finding Unused Indexes\n'));

  const db = Database.getInstance();

  console.log(chalk.gray('Unused indexes waste space and slow down writes'));
  console.log(chalk.gray('Regularly check and remove unused indexes\n'));

  // Show all indexes on users table
  console.log(chalk.yellow('Indexes on users table:'));
  const indexes = await db.execute<any[]>('SHOW INDEX FROM users');

  indexes.forEach(idx => {
    console.log(chalk.white(`  ${idx.Key_name} on ${idx.Column_name}`));
  });

  console.log(chalk.gray('\n💡 In production, use:'));
  console.log(chalk.gray('   SELECT * FROM sys.schema_unused_indexes;'));
  console.log(chalk.gray('   to find indexes that are never used\n'));
}

// Main execution
export async function runIndexOptimization() {
  const db = Database.getInstance();

  try {
    await db.testConnection();

    console.log(chalk.bold.cyan('\n🎯 Index Optimization Strategies\n'));

    await example1_singleColumnIndex();
    await example2_compositeIndexOrder();
    await example3_selectivityMatters();
    await example4_partialIndex();
    await example5_indexMaintenance();
    await example6_unusedIndexes();

    console.log(chalk.bold.green('\n✅ All index optimization examples completed!\n'));
    console.log(chalk.bold.yellow('Best Practices:'));
    console.log(chalk.white('  1. Index high-selectivity columns'));
    console.log(chalk.white('  2. Order matters in composite indexes'));
    console.log(chalk.white('  3. Too many indexes slow down writes'));
    console.log(chalk.white('  4. Remove unused indexes'));
    console.log(chalk.white('  5. Consider partial indexes for filtered queries\n'));

  } catch (error) {
    console.error(chalk.red('Error:', error));
  } finally {
    await db.close();
  }
}

if (require.main === module) {
  runIndexOptimization();
}
