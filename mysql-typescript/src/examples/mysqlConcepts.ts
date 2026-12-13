/**
 * MySQL Concepts Examples
 * 
 * File này chứa các ví dụ về các khái niệm MySQL quan trọng:
 * - CRUD Operations
 * - JOIN Queries
 * - Aggregate Functions
 * - GROUP BY và HAVING
 * - Transactions
 * - Indexes và Performance
 * 
 * Chạy file này để xem các ví dụ trong action:
 * npx tsx src/examples/mysqlConcepts.ts
 */

import prisma from '../config/database';

// ============================================
// 1. CRUD OPERATIONS
// ============================================

async function crudExamples() {
  console.log('\n=== CRUD OPERATIONS ===\n');

  // CREATE
  const newUser = await prisma.user.create({
    data: {
      email: 'example@test.com',
      username: 'exampleuser',
      firstName: 'Example',
      lastName: 'User',
      password: 'hashed_password',
    },
  });
  console.log('✅ Created user:', newUser.id);

  // READ
  const user = await prisma.user.findUnique({
    where: { id: newUser.id },
  });
  console.log('✅ Found user:', user?.username);

  // UPDATE
  const updatedUser = await prisma.user.update({
    where: { id: newUser.id },
    data: { firstName: 'Updated' },
  });
  console.log('✅ Updated user:', updatedUser.firstName);

  // DELETE
  await prisma.user.delete({
    where: { id: newUser.id },
  });
  console.log('✅ Deleted user');
}

// ============================================
// 2. JOIN QUERIES
// ============================================

async function joinExamples() {
  console.log('\n=== JOIN QUERIES ===\n');

  // INNER JOIN: Lấy posts với author info
  const postsWithAuthors = await prisma.post.findMany({
    include: {
      author: {
        select: {
          id: true,
          username: true,
          firstName: true,
          lastName: true,
        },
      },
    },
    take: 5,
  });

  console.log('✅ Posts with authors (INNER JOIN):');
  postsWithAuthors.forEach((post) => {
    console.log(`  - ${post.title} by ${post.author.username}`);
  });

  // LEFT JOIN: Lấy users với posts (kể cả users không có posts)
  const usersWithPosts = await prisma.user.findMany({
    include: {
      posts: {
        take: 3,
      },
    },
    take: 5,
  });

  console.log('\n✅ Users with posts (LEFT JOIN):');
  usersWithPosts.forEach((user) => {
    console.log(`  - ${user.username}: ${user.posts.length} posts`);
  });
}

// ============================================
// 3. AGGREGATE FUNCTIONS
// ============================================

async function aggregateExamples() {
  console.log('\n=== AGGREGATE FUNCTIONS ===\n');

  // COUNT
  const totalUsers = await prisma.user.count();
  const totalPosts = await prisma.post.count();
  console.log(`✅ Total users: ${totalUsers}`);
  console.log(`✅ Total posts: ${totalPosts}`);

  // AVG (Average)
  const avgViews = await prisma.$queryRaw<Array<{ avgViews: number }>>`
    SELECT AVG(viewCount) as avgViews
    FROM posts
  `;
  console.log(`✅ Average views: ${avgViews[0]?.avgViews || 0}`);

  // SUM
  const totalStats = await prisma.$queryRaw<Array<{
    totalViews: bigint;
    totalLikes: bigint;
  }>>`
    SELECT 
      SUM(viewCount) as totalViews,
      SUM(likeCount) as totalLikes
    FROM posts
  `;
  console.log(`✅ Total views: ${Number(totalStats[0]?.totalViews || 0)}`);
  console.log(`✅ Total likes: ${Number(totalStats[0]?.totalLikes || 0)}`);

  // MAX / MIN
  const maxViews = await prisma.$queryRaw<Array<{ maxViews: number }>>`
    SELECT MAX(viewCount) as maxViews
    FROM posts
  `;
  console.log(`✅ Max views: ${maxViews[0]?.maxViews || 0}`);
}

// ============================================
// 4. GROUP BY và HAVING
// ============================================

async function groupByExamples() {
  console.log('\n=== GROUP BY và HAVING ===\n');

  // GROUP BY: Đếm posts theo author
  const postCountByAuthor = await prisma.post.groupBy({
    by: ['authorId'],
    _count: {
      id: true,
    },
    orderBy: {
      _count: {
        id: 'desc',
      },
    },
  });

  console.log('✅ Post count by author (GROUP BY):');
  for (const item of postCountByAuthor) {
    const author = await prisma.user.findUnique({
      where: { id: item.authorId },
    });
    console.log(`  - ${author?.username}: ${item._count.id} posts`);
  }

  // GROUP BY với HAVING: Authors có ít nhất 2 posts
  const activeAuthors = await prisma.$queryRaw<Array<{
    authorId: number;
    postCount: bigint;
  }>>`
    SELECT 
      authorId,
      COUNT(*) as postCount
    FROM posts
    GROUP BY authorId
    HAVING COUNT(*) >= 2
    ORDER BY postCount DESC
  `;

  console.log('\n✅ Authors with at least 2 posts (HAVING):');
  for (const item of activeAuthors) {
    const author = await prisma.user.findUnique({
      where: { id: item.authorId },
    });
    console.log(`  - ${author?.username}: ${item.postCount} posts`);
  }
}

// ============================================
// 5. TRANSACTIONS
// ============================================

async function transactionExamples() {
  console.log('\n=== TRANSACTIONS ===\n');

  try {
    // Tạo user và post trong một transaction
    const result = await prisma.$transaction(async (tx) => {
      // Tạo user
      const user = await tx.user.create({
        data: {
          email: 'transaction@test.com',
          username: 'transactionuser',
          firstName: 'Transaction',
          lastName: 'User',
          password: 'hashed_password',
        },
      });

      // Tạo post
      const post = await tx.post.create({
        data: {
          title: 'Transaction Example Post',
          content: 'This post was created in a transaction',
          authorId: user.id,
          published: true,
        },
      });

      return { user, post };
    });

    console.log('✅ Transaction completed:');
    console.log(`  - User: ${result.user.username}`);
    console.log(`  - Post: ${result.post.title}`);

    // Cleanup
    await prisma.post.delete({ where: { id: result.post.id } });
    await prisma.user.delete({ where: { id: result.user.id } });
  } catch (error) {
    console.error('❌ Transaction failed:', error);
  }
}

// ============================================
// 6. INDEXES và PERFORMANCE
// ============================================

async function indexExamples() {
  console.log('\n=== INDEXES và PERFORMANCE ===\n');

  // Query sử dụng index trên email
  console.log('✅ Query using email index:');
  const startTime1 = Date.now();
  const userByEmail = await prisma.user.findUnique({
    where: { email: 'john.doe@example.com' },
  });
  const time1 = Date.now() - startTime1;
  console.log(`  - Found user: ${userByEmail?.username} (${time1}ms)`);

  // Query sử dụng index trên username
  console.log('\n✅ Query using username index:');
  const startTime2 = Date.now();
  const userByUsername = await prisma.user.findUnique({
    where: { username: 'johndoe' },
  });
  const time2 = Date.now() - startTime2;
  console.log(`  - Found user: ${userByUsername?.email} (${time2}ms)`);

  // EXPLAIN query để xem execution plan
  console.log('\n✅ EXPLAIN query (execution plan):');
  const explainResult = await prisma.$queryRaw`
    EXPLAIN SELECT * FROM users WHERE email = 'john.doe@example.com'
  `;
  console.log('  Execution plan:', JSON.stringify(explainResult, null, 2));
}

// ============================================
// MAIN FUNCTION
// ============================================

async function main() {
  console.log('🚀 MySQL Concepts Examples\n');
  console.log('='.repeat(50));

  try {
    await crudExamples();
    await joinExamples();
    await aggregateExamples();
    await groupByExamples();
    await transactionExamples();
    await indexExamples();

    console.log('\n' + '='.repeat(50));
    console.log('✅ All examples completed successfully!');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Chạy examples nếu file được execute trực tiếp
if (require.main === module) {
  main();
}

export {
  crudExamples,
  joinExamples,
  aggregateExamples,
  groupByExamples,
  transactionExamples,
  indexExamples,
};

