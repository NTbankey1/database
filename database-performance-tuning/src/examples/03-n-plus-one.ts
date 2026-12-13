import chalk from 'chalk';
import Database from '../config/database';
import { PerformanceTimer, displayComparison } from '../utils/helpers';

/**
 * Example 3: Solving the N+1 Query Problem
 * 
 * One of the most common performance issues in database applications
 */

interface User {
  id: number;
  username: string;
  email: string;
}

interface Post {
  id: number;
  user_id: number;
  title: string;
  content: string;
}

interface PostWithAuthor extends Post {
  author_username?: string;
  author_email?: string;
}

async function example1_demonstrateN1Problem() {
  console.log(chalk.bold.blue('\n📚 Example 1: The N+1 Problem\n'));

  const db = Database.getInstance();

  console.log(chalk.red('❌ BAD: N+1 Queries Pattern\n'));
  console.log(chalk.gray('This is what happens when you fetch related data in a loop:\n'));

  const { result: posts, duration } = await PerformanceTimer.measure(
    'N+1 Pattern (1 + N queries)',
    async () => {
      // 1. First query: Get all posts
      const posts = await db.execute<Post[]>('SELECT * FROM posts LIMIT 10');

      // 2. Then N queries: Get author for each post
      const postsWithAuthors: PostWithAuthor[] = [];
      for (const post of posts) {
        // This runs a separate query for EACH post!
        const [author] = await db.execute<User[]>(
          'SELECT username, email FROM users WHERE id = ?',
          [post.user_id]
        );
        postsWithAuthors.push({
          ...post,
          author_username: author?.username,
          author_email: author?.email,
        });
      }

      return postsWithAuthors;
    }
  );

  console.log(chalk.red(`\n  Total queries executed: 1 + ${posts.length} = ${posts.length + 1} queries`));
  console.log(chalk.red(`  If you had 1000 posts, this would be 1001 queries! 😱\n`));
}

async function example2_solutionJoin() {
  console.log(chalk.bold.blue('\n📚 Example 2: Solution - Use JOIN\n'));

  const db = Database.getInstance();

  console.log(chalk.green('✅ GOOD: Single Query with JOIN\n'));

  const { result, duration } = await PerformanceTimer.measure(
    'Single JOIN query',
    async () => {
      const query = `
        SELECT 
          p.*,
          u.username as author_username,
          u.email as author_email
        FROM posts p
        INNER JOIN users u ON p.user_id = u.id
        LIMIT 10
      `;
      return await db.execute<PostWithAuthor[]>(query);
    }
  );

  console.log(chalk.green(`\n  Total queries executed: 1 query`));
  console.log(chalk.green(`  Fetched ${result.length} posts with authors in a single query! ✨\n`));
}

async function example3_comparison() {
  console.log(chalk.bold.blue('\n📚 Example 3: Performance Comparison\n'));

  const db = Database.getInstance();

  // N+1 approach
  const { duration: time1 } = await PerformanceTimer.measure(
    'N+1 approach',
    async () => {
      const posts = await db.execute<Post[]>('SELECT * FROM posts LIMIT 100');
      const postsWithAuthors: PostWithAuthor[] = [];

      for (const post of posts) {
        const [author] = await db.execute<User[]>(
          'SELECT username, email FROM users WHERE id = ?',
          [post.user_id]
        );
        postsWithAuthors.push({
          ...post,
          author_username: author?.username,
          author_email: author?.email,
        });
      }

      return postsWithAuthors;
    }
  );

  // JOIN approach
  const { duration: time2 } = await PerformanceTimer.measure(
    'JOIN approach',
    async () => {
      const query = `
        SELECT 
          p.*,
          u.username as author_username,
          u.email as author_email
        FROM posts p
        INNER JOIN users u ON p.user_id = u.id
        LIMIT 100
      `;
      return await db.execute<PostWithAuthor[]>(query);
    }
  );

  displayComparison('N+1 approach (101 queries)', time1, 'JOIN approach (1 query)', time2);
}

async function example4_inClause() {
  console.log(chalk.bold.blue('\n📚 Example 4: Alternative Solution - IN Clause\n'));

  const db = Database.getInstance();

  console.log(chalk.blue('✅ ALTERNATIVE: Two Queries with IN Clause\n'));
  console.log(chalk.gray('Useful when JOIN is not possible or practical\n'));

  const { duration } = await PerformanceTimer.measure(
    'IN clause approach',
    async () => {
      // 1. Get all posts
      const posts = await db.execute<Post[]>('SELECT * FROM posts LIMIT 100');

      // 2. Get all unique user IDs
      const userIds = [...new Set(posts.map(p => p.user_id))];

      // 3. Fetch all users in ONE query
      const users = await db.execute<User[]>(
        `SELECT id, username, email FROM users WHERE id IN (${userIds.map(() => '?').join(',')})`,
        userIds
      );

      // 4. Create a map for fast lookup
      const userMap = new Map(users.map(u => [u.id, u]));

      // 5. Combine posts with authors
      const postsWithAuthors = posts.map(post => ({
        ...post,
        author_username: userMap.get(post.user_id)?.username,
        author_email: userMap.get(post.user_id)?.email,
      }));

      return postsWithAuthors;
    }
  );

  console.log(chalk.blue('\n  Total queries: 2 (posts + users)'));
  console.log(chalk.gray('  This is much better than N+1, though JOIN is still faster\n'));
}

async function example5_subquery() {
  console.log(chalk.bold.blue('\n📚 Example 5: Using Subqueries\n'));

  const db = Database.getInstance();

  console.log(chalk.yellow('Subquery approach (correlated subquery):'));

  const query = `
    SELECT 
      p.*,
      (SELECT u.username FROM users u WHERE u.id = p.user_id) as author_username,
      (SELECT u.email FROM users u WHERE u.id = p.user_id) as author_email
    FROM posts p
    LIMIT 10
  `;

  const { duration } = await PerformanceTimer.measure('Subquery approach', () =>
    db.execute<PostWithAuthor[]>(query)
  );

  console.log(chalk.yellow('\n⚠️  NOTE: Correlated subqueries can be slow'));
  console.log(chalk.gray('  MySQL has to execute the subquery for each row'));
  console.log(chalk.gray('  JOIN is usually faster\n'));
}

async function example6_batchProcessing() {
  console.log(chalk.bold.blue('\n📚 Example 6: Batch Processing Pattern\n'));

  const db = Database.getInstance();

  console.log(chalk.green('When processing large datasets, batch the lookups:\n'));

  const BATCH_SIZE = 50;

  const { duration } = await PerformanceTimer.measure(
    `Batch processing (batch size: ${BATCH_SIZE})`,
    async () => {
      // Get posts in batches
      const allPosts: Post[] = await db.execute('SELECT * FROM posts LIMIT 500');
      const results: PostWithAuthor[] = [];

      // Process in batches to avoid IN clause limits
      for (let i = 0; i < allPosts.length; i += BATCH_SIZE) {
        const batch = allPosts.slice(i, i + BATCH_SIZE);
        const userIds = [...new Set(batch.map(p => p.user_id))];

        const users = await db.execute<User[]>(
          `SELECT id, username, email FROM users WHERE id IN (${userIds.map(() => '?').join(',')})`,
          userIds
        );

        const userMap = new Map(users.map(u => [u.id, u]));

        const batchWithAuthors = batch.map(post => ({
          ...post,
          author_username: userMap.get(post.user_id)?.username,
          author_email: userMap.get(post.user_id)?.email,
        }));

        results.push(...batchWithAuthors);
      }

      return results;
    }
  );

  console.log(chalk.green(`\n  Processed 500 posts in batches of ${BATCH_SIZE}`));
  console.log(chalk.gray('  Good for very large datasets or when JOIN isn\'t possible\n'));
}

// Main execution
export async function runN1Examples() {
  const db = Database.getInstance();

  try {
    await db.testConnection();

    console.log(chalk.bold.cyan('\n🎯 Solving the N+1 Query Problem\n'));
    console.log(chalk.gray('The N+1 problem is one of the most common performance killers'));
    console.log(chalk.gray('in database applications. Let\'s see how to solve it!\n'));

    await example1_demonstrateN1Problem();
    await example2_solutionJoin();
    await example3_comparison();
    await example4_inClause();
    await example5_subquery();
    await example6_batchProcessing();

    console.log(chalk.bold.green('\n✅ All N+1 examples completed!\n'));
    console.log(chalk.bold.yellow('Solutions Ranking (best to worst):'));
    console.log(chalk.white('  1. ⭐⭐⭐ JOIN - Single query, fastest'));
    console.log(chalk.white('  2. ⭐⭐ IN clause - Two queries, good fallback'));
    console.log(chalk.white('  3. ⭐ Batch processing - For very large datasets'));
    console.log(chalk.white('  4. ❌ Subqueries - Usually slower than JOIN'));
    console.log(chalk.white('  5. ❌❌ N+1 loops - Never do this!\n'));

  } catch (error) {
    console.error(chalk.red('Error:', error));
  } finally {
    await db.close();
  }
}

if (require.main === module) {
  runN1Examples();
}
