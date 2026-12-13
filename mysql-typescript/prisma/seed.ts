import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Seed script để tạo dữ liệu mẫu cho database
 * Chạy: npm run prisma:seed
 */
async function main() {
  console.log('🌱 Seeding database...');

  // Xóa dữ liệu cũ (trong development)
  await prisma.post.deleteMany();
  await prisma.user.deleteMany();

  // Tạo users
  const user1 = await prisma.user.create({
    data: {
      email: 'john.doe@example.com',
      username: 'johndoe',
      firstName: 'John',
      lastName: 'Doe',
      password: 'hashed_password_1', // Trong thực tế nên hash password
      isActive: true,
    },
  });

  const user2 = await prisma.user.create({
    data: {
      email: 'jane.smith@example.com',
      username: 'janesmith',
      firstName: 'Jane',
      lastName: 'Smith',
      password: 'hashed_password_2',
      isActive: true,
    },
  });

  const user3 = await prisma.user.create({
    data: {
      email: 'bob.johnson@example.com',
      username: 'bobjohnson',
      firstName: 'Bob',
      lastName: 'Johnson',
      password: 'hashed_password_3',
      isActive: false,
    },
  });

  console.log('✅ Created users:', { user1: user1.id, user2: user2.id, user3: user3.id });

  // Tạo posts cho user1
  const posts1 = await Promise.all([
    prisma.post.create({
      data: {
        title: 'Getting Started with MySQL',
        content: 'MySQL is a powerful relational database management system...',
        authorId: user1.id,
        published: true,
        viewCount: 150,
        likeCount: 25,
      },
    }),
    prisma.post.create({
      data: {
        title: 'Understanding Database Indexes',
        content: 'Indexes are crucial for query performance...',
        authorId: user1.id,
        published: true,
        viewCount: 200,
        likeCount: 40,
      },
    }),
    prisma.post.create({
      data: {
        title: 'Draft: Advanced SQL Queries',
        content: 'This is a draft post...',
        authorId: user1.id,
        published: false,
        viewCount: 5,
        likeCount: 0,
      },
    }),
  ]);

  // Tạo posts cho user2
  const posts2 = await Promise.all([
    prisma.post.create({
      data: {
        title: 'Prisma ORM Best Practices',
        content: 'Prisma makes database access easy and type-safe...',
        authorId: user2.id,
        published: true,
        viewCount: 300,
        likeCount: 60,
      },
    }),
    prisma.post.create({
      data: {
        title: 'Database Transactions Explained',
        content: 'Transactions ensure data integrity...',
        authorId: user2.id,
        published: true,
        viewCount: 180,
        likeCount: 35,
      },
    }),
  ]);

  // Tạo posts cho user3 (inactive user)
  await prisma.post.create({
    data: {
      title: 'Old Post from Inactive User',
      content: 'This post is from an inactive user...',
      authorId: user3.id,
      published: false,
      viewCount: 10,
      likeCount: 1,
    },
  });

  console.log('✅ Created posts');
  console.log(`   - User 1 (${user1.username}): ${posts1.length} posts`);
  console.log(`   - User 2 (${user2.username}): ${posts2.length} posts`);
  console.log(`   - User 3 (${user3.username}): 1 post`);

  console.log('\n🎉 Seeding completed!');
  console.log('\n📊 Database Statistics:');
  
  const totalUsers = await prisma.user.count();
  const totalPosts = await prisma.post.count();
  const publishedPosts = await prisma.post.count({ where: { published: true } });
  
  console.log(`   - Total Users: ${totalUsers}`);
  console.log(`   - Total Posts: ${totalPosts}`);
  console.log(`   - Published Posts: ${publishedPosts}`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

