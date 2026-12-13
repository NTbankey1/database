import chalk from 'chalk';
import Database from '../config/database';

/**
 * Seed large dataset for performance testing
 * 
 * This script generates:
 * - 100,000 users
 * - 500,000 posts
 * - 1,000,000 comments (optional)
 */

const BATCH_SIZE = 1000;

async function seedUsers(count: number) {
  const db = Database.getInstance();
  console.log(chalk.yellow(`\n📝 Seeding ${count} users in batches of ${BATCH_SIZE}...`));

  const cities = ['New York', 'London', 'Tokyo', 'Paris', 'Singapore', 'Sydney', 'Berlin', 'Toronto'];
  const countries = ['USA', 'UK', 'Japan', 'France', 'Singapore', 'Australia', 'Germany', 'Canada'];
  const firstNames = ['John', 'Jane', 'Alex', 'Emma', 'Michael', 'Sarah', 'David', 'Lisa'];
  const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Miller', 'Davis', 'Garcia'];

  for (let i = 0; i < count; i += BATCH_SIZE) {
    const batch = [];
    const batchSize = Math.min(BATCH_SIZE, count - i);

    for (let j = 0; j < batchSize; j++) {
      const idx = i + j;
      const city = cities[Math.floor(Math.random() * cities.length)];
      const country = countries[Math.floor(Math.random() * countries.length)];
      const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
      const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
      const age = 18 + Math.floor(Math.random() * 50);

      batch.push([
        `user${idx}@example.com`,
        `user${idx}`,
        firstName,
        lastName,
        age,
        city,
        country
      ]);
    }

    const placeholders = batch.map(() => '(?, ?, ?, ?, ?, ?, ?)').join(',');
    const values = batch.flat();

    await db.execute(
      `INSERT INTO users (email, username, first_name, last_name, age, city, country) VALUES ${placeholders}`,
      values
    );

    if ((i + BATCH_SIZE) % 10000 === 0) {
      console.log(chalk.gray(`  Inserted ${i + BATCH_SIZE} users...`));
    }
  }

  console.log(chalk.green(`✅ Inserted ${count} users`));
}

async function seedPosts(count: number) {
  const db = Database.getInstance();
  console.log(chalk.yellow(`\n📝 Seeding ${count} posts in batches of ${BATCH_SIZE}...`));

  // Get user count
  const [{ total }] = await db.execute<any[]>('SELECT COUNT(*) as total FROM users');
  const userCount = total;

  if (userCount === 0) {
    console.log(chalk.red('⚠️  No users found. Please seed users first.'));
    return;
  }

  const categories = ['tech', 'lifestyle', 'business', 'health', 'sports', 'entertainment'];
  const titles = [
    'Getting Started with',
    'Advanced Guide to',
    'Best Practices for',
    'Introduction to',
    'Mastering',
    'Understanding',
    'Deep Dive into'
  ];

  for (let i = 0; i < count; i += BATCH_SIZE) {
    const batch = [];
    const batchSize = Math.min(BATCH_SIZE, count - i);

    for (let j = 0; j < batchSize; j++) {
      const idx = i + j;
      const userId = Math.floor(Math.random() * userCount) + 1;
      const category = categories[Math.floor(Math.random() * categories.length)];
      const titlePrefix = titles[Math.floor(Math.random() * titles.length)];
      const title = `${titlePrefix} ${category} #${idx}`;
      const content = `This is the content for post ${idx}. `.repeat(10);
      const viewCount = Math.floor(Math.random() * 10000);
      const likeCount = Math.floor(Math.random() * 1000);
      const published = Math.random() > 0.3; // 70% published

      batch.push([
        userId,
        title,
        content,
        category,
        viewCount,
        likeCount,
        published
      ]);
    }

    const placeholders = batch.map(() => '(?, ?, ?, ?, ?, ?, ?)').join(',');
    const values = batch.flat();

    await db.execute(
      `INSERT INTO posts (user_id, title, content, category, view_count, like_count, published) VALUES ${placeholders}`,
      values
    );

    if ((i + BATCH_SIZE) % 10000 === 0) {
      console.log(chalk.gray(`  Inserted ${i + BATCH_SIZE} posts...`));
    }
  }

  console.log(chalk.green(`✅ Inserted ${count} posts`));
}

async function seedComments(count: number) {
  const db = Database.getInstance();
  console.log(chalk.yellow(`\n📝 Seeding ${count} comments in batches of ${BATCH_SIZE}...`));

  // Get counts
  const [{ userTotal }] = await db.execute<any[]>('SELECT COUNT(*) as userTotal FROM users');
  const [{ postTotal }] = await db.execute<any[]>('SELECT COUNT(*) as postTotal FROM posts');

  if (userTotal === 0 || postTotal === 0) {
    console.log(chalk.red('⚠️  No users or posts found. Please seed users and posts first.'));
    return;
  }

  const comments = [
    'Great post!',
    'Thanks for sharing!',
    'Very informative',
    'I learned a lot from this',
    'Could you elaborate more on this?',
    'Interesting perspective',
  ];

  for (let i = 0; i < count; i += BATCH_SIZE) {
    const batch = [];
    const batchSize = Math.min(BATCH_SIZE, count - i);

    for (let j = 0; j < batchSize; j++) {
      const postId = Math.floor(Math.random() * postTotal) + 1;
      const userId = Math.floor(Math.random() * userTotal) + 1;
      const content = comments[Math.floor(Math.random() * comments.length)];

      batch.push([postId, userId, content]);
    }

    const placeholders = batch.map(() => '(?, ?, ?)').join(',');
    const values = batch.flat();

    await db.execute(
      `INSERT INTO comments (post_id, user_id, content) VALUES ${placeholders}`,
      values
    );

    if ((i + BATCH_SIZE) % 10000 === 0) {
      console.log(chalk.gray(`  Inserted ${i + BATCH_SIZE} comments...`));
    }
  }

  console.log(chalk.green(`✅ Inserted ${count} comments`));
}

async function clearData() {
  const db = Database.getInstance();
  console.log(chalk.yellow('\n🗑️  Clearing existing data...'));

  await db.execute('SET FOREIGN_KEY_CHECKS = 0');
  await db.execute('TRUNCATE TABLE comments');
  await db.execute('TRUNCATE TABLE posts');
  await db.execute('TRUNCATE TABLE users');
  await db.execute('TRUNCATE TABLE orders');
  await db.execute('SET FOREIGN_KEY_CHECKS = 1');

  console.log(chalk.green('✅ Data cleared'));
}

async function showStats() {
  const db = Database.getInstance();
  console.log(chalk.bold.cyan('\n📊 Database Statistics:\n'));

  const [{ userCount }] = await db.execute<any[]>('SELECT COUNT(*) as userCount FROM users');
  const [{ postCount }] = await db.execute<any[]>('SELECT COUNT(*) as postCount FROM posts');
  const [{ commentCount }] = await db.execute<any[]>('SELECT COUNT(*) as commentCount FROM comments');

  console.log(chalk.white(`  Users: ${userCount.toLocaleString()}`));
  console.log(chalk.white(`  Posts: ${postCount.toLocaleString()}`));
  console.log(chalk.white(`  Comments: ${commentCount.toLocaleString()}`));
  console.log('');
}

export async function seedDatabase() {
  const db = Database.getInstance();

  try {
    await db.testConnection();

    console.log(chalk.bold.cyan('\n🌱 Seeding Large Dataset for Performance Testing\n'));

    // Clear existing data
    await clearData();

    // Seed data
    await seedUsers(100000);      // 100k users
    await seedPosts(500000);      // 500k posts
    await seedComments(1000000);  // 1M comments

    // Show stats
    await showStats();

    console.log(chalk.bold.green('✅ Database seeding completed!\n'));
    console.log(chalk.gray('You can now run the performance examples with realistic data.\n'));

  } catch (error) {
    console.error(chalk.red('Error seeding database:', error));
  } finally {
    await db.close();
  }
}

// Run if executed directly
if (require.main === module) {
  seedDatabase();
}
