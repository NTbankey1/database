import chalk from 'chalk';
import Database from '../config/database';

// Quick seed for testing - just 1000 users and 5000 posts
async function quickSeed() {
  const db = Database.getInstance();

  try {
    await db.testConnection();

    console.log(chalk.yellow('\n🌱 Quick seeding for testing...\n'));

    // Clear data
    await db.execute('SET FOREIGN_KEY_CHECKS = 0');
    await db.execute('TRUNCATE TABLE comments');
    await db.execute('TRUNCATE TABLE posts');
    await db.execute('TRUNCATE TABLE users');
    await db.execute('SET FOREIGN_KEY_CHECKS = 1');

    // Seed 1000 users
    console.log(chalk.gray('Inserting 1000 users...'));
    for (let i = 0; i < 1000; i++) {
      await db.execute(
        'INSERT INTO users (email, username, first_name, last_name, age, city, country) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [`user${i}@example.com`, `user${i}`, 'Test', 'User', 25, 'City', 'Country']
      );
    }
    console.log(chalk.green('✅ Users inserted'));

    // Seed 5000 posts
    console.log(chalk.gray('Inserting 5000 posts...'));
    for (let i = 0; i < 5000; i++) {
      const userId = Math.floor(Math.random() * 1000) + 1;
      await db.execute(
        'INSERT INTO posts (user_id, title, content, category, view_count, like_count, published) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [userId, `Post ${i}`, `Content ${i}`, 'tech', 100, 10, true]
      );
    }
    console.log(chalk.green('✅ Posts inserted'));

    console.log(chalk.bold.green('\n✅ Quick seed completed!\n'));

  } catch (error) {
    console.error(chalk.red('Error:', error));
  } finally {
    await db.close();
  }
}

quickSeed();
