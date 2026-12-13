import chalk from 'chalk';
import Database from './config/database';
import { runExplainExamples } from './examples/01-explain-analysis';
import { runIndexOptimization } from './examples/02-index-optimization';
import { runN1Examples } from './examples/03-n-plus-one';
import { runQueryRewriting } from './examples/04-query-rewriting';
import { runPaginationExamples } from './examples/05-pagination';
import { seedDatabase } from './test-data/seed-large-dataset';

async function showMenu() {
  console.log(chalk.bold.cyan('\n╔════════════════════════════════════════════════════════╗'));
  console.log(chalk.bold.cyan('║  Query Optimization & Performance Tuning Examples  ║'));
  console.log(chalk.bold.cyan('╚════════════════════════════════════════════════════════╝\n'));

  console.log(chalk.yellow('What would you like to run?\n'));
  console.log(chalk.white('  0️⃣  Seed Database (Generate test data)'));
  console.log(chalk.white('  1️⃣  EXPLAIN Analysis Examples'));
  console.log(chalk.white('  2️⃣  Index Optimization Examples'));
  console.log(chalk.white('  3️⃣  N+1 Problem Solutions'));
  console.log(chalk.white('  4️⃣  Query Rewriting Examples'));
  console.log(chalk.white('  5️⃣  Pagination Strategies'));
  console.log(chalk.white('  6️⃣  Run All Examples'));
  console.log(chalk.white('  7️⃣  Exit\n'));
}

async function runAllExamples() {
  console.log(chalk.bold.magenta('\n🚀 Running All Examples...\n'));

  await runExplainExamples();
  await runIndexOptimization();
  await runN1Examples();
  await runQueryRewriting();
  await runPaginationExamples();

  console.log(chalk.bold.green('\n🎉 All examples completed successfully!\n'));
}

async function main() {
  const db = Database.getInstance();

  try {
    // Test connection
    await db.testConnection();

    // Show welcome message
    console.log(chalk.bold.green('\n✅ Connected to MySQL!'));
    console.log(chalk.gray('This project demonstrates query optimization techniques'));
    console.log(chalk.gray('for MySQL databases using real-world examples.\n'));

    // Check if database has data
    const [{ count }] = await db.execute<any[]>('SELECT COUNT(*) as count FROM users');

    if (count === 0) {
      console.log(chalk.yellow('\n⚠️  Database is empty!'));
      console.log(chalk.white('Please run the seeding script first:\n'));
      console.log(chalk.cyan('  npm run seed'));
      console.log(chalk.gray('\nThis will generate 100k users, 500k posts, and 1M comments'));
      console.log(chalk.gray('for realistic performance testing.\n'));
      return;
    }

    console.log(chalk.green(`✅ Database has ${count.toLocaleString()} users`));

    // Get command line argument
    const arg = process.argv[2];

    if (arg === 'all' || arg === '6') {
      await runAllExamples();
    } else if (arg === 'seed' || arg === '0') {
      await seedDatabase();
    } else if (arg === 'explain' || arg === '1') {
      await runExplainExamples();
    } else if (arg === 'index' || arg === '2') {
      await runIndexOptimization();
    } else if (arg === 'n1' || arg === '3') {
      await runN1Examples();
    } else if (arg === 'rewrite' || arg === '4') {
      await runQueryRewriting();
    } else if (arg === 'pagination' || arg === '5') {
      await runPaginationExamples();
    } else {
      // Show menu and instructions
      await showMenu();
      console.log(chalk.gray('Run examples with:\n'));
      console.log(chalk.cyan('  npm run dev [option]'));
      console.log(chalk.gray('\nExamples:'));
      console.log(chalk.white('  npm run dev seed'));
      console.log(chalk.white('  npm run dev explain'));
      console.log(chalk.white('  npm run dev all\n'));
    }

  } catch (error) {
    console.error(chalk.red('\n❌ Error:', error));
    process.exit(1);
  } finally {
    await db.close();
  }
}

// Start the application
main();
