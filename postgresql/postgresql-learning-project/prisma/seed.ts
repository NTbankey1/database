import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Seed script tạo dữ liệu mẫu cho PostgreSQL Learning Project.
 * Chạy: npm run prisma:seed
 *
 * Dữ liệu minh hoạ các tính năng PostgreSQL-specific:
 * - JSONB (metadata, socialLinks)
 * - Array fields (tags)
 * - Relationships: User 1-1 UserProfile, User 1-N Post/Comment
 */
async function main() {
  console.log('🌱 Seeding PostgreSQL database...');

  // Xoá dữ liệu cũ (theo thứ tự khoá ngoại)
  await prisma.comment.deleteMany();
  await prisma.post.deleteMany();
  await prisma.userProfile.deleteMany();
  await prisma.user.deleteMany();

  // ============================================
  // USERS + PROFILES
  // ============================================
  const alice = await prisma.user.create({
    data: {
      email: 'alice@example.com',
      username: 'alice',
      firstName: 'Alice',
      lastName: 'Nguyen',
      password: 'hashed_password_alice', // Trong thực tế nên hash password
      isActive: true,
      tags: ['postgresql', 'backend', 'typescript'],
      metadata: { role: 'admin', theme: 'dark' },
      profile: {
        create: {
          bio: 'Backend engineer learning PostgreSQL features',
          location: 'Ho Chi Minh City',
          website: 'https://alice.example.com',
          socialLinks: { github: 'https://github.com/alice', twitter: '@alice' },
        },
      },
    },
  });

  const bob = await prisma.user.create({
    data: {
      email: 'bob@example.com',
      username: 'bob',
      firstName: 'Bob',
      lastName: 'Tran',
      password: 'hashed_password_bob',
      isActive: true,
      tags: ['nodejs', 'prisma', 'sql'],
      metadata: { role: 'author', theme: 'light' },
      profile: {
        create: {
          bio: 'Full-stack developer exploring JSONB and array fields',
          location: 'Ha Noi',
          socialLinks: { github: 'https://github.com/bob' },
        },
      },
    },
  });

  const carol = await prisma.user.create({
    data: {
      email: 'carol@example.com',
      username: 'carol',
      firstName: 'Carol',
      lastName: 'Le',
      password: 'hashed_password_carol',
      isActive: false,
      tags: ['databases', 'learning'],
      metadata: { role: 'reader' },
    },
  });

  console.log('✅ Created users:', { alice: alice.id, bob: bob.id, carol: carol.id });

  // ============================================
  // POSTS
  // ============================================
  const introPost = await prisma.post.create({
    data: {
      title: 'Getting Started with PostgreSQL',
      content:
        'PostgreSQL is a powerful open-source relational database with advanced features...',
      slug: 'getting-started-with-postgresql',
      tags: ['postgresql', 'beginner'],
      metadata: { readingTime: 5, coverImage: '/images/postgres-intro.png' },
      published: true,
      publishedAt: new Date(),
      authorId: alice.id,
    },
  });

  const jsonbPost = await prisma.post.create({
    data: {
      title: 'Working with JSONB in PostgreSQL',
      content:
        'JSONB stores JSON documents in a binary format that supports indexing with GIN...',
      slug: 'working-with-jsonb',
      tags: ['postgresql', 'jsonb', 'indexing'],
      metadata: { readingTime: 8, series: 'postgres-deep-dive' },
      published: true,
      publishedAt: new Date(),
      viewCount: 120,
      likeCount: 15,
      authorId: alice.id,
    },
  });

  const ftsPost = await prisma.post.create({
    data: {
      title: 'Full-Text Search with tsvector',
      content:
        'PostgreSQL ships built-in full-text search using tsvector, tsquery and GIN indexes...',
      slug: 'full-text-search-tsvector',
      tags: ['postgresql', 'search', 'gin'],
      metadata: { readingTime: 10, series: 'postgres-deep-dive' },
      published: false,
      authorId: bob.id,
    },
  });

  const arraysDraft = await prisma.post.create({
    data: {
      title: 'Arrays and GIN Indexes',
      content: 'Draft covering array operators and GIN indexes for array columns...',
      slug: 'arrays-and-gin-indexes',
      tags: ['postgresql', 'arrays', 'draft'],
      metadata: { readingTime: 3 },
      published: false,
      authorId: bob.id,
    },
  });

  console.log('✅ Created posts:', {
    introPost: introPost.id,
    jsonbPost: jsonbPost.id,
    ftsPost: ftsPost.id,
    arraysDraft: arraysDraft.id,
  });

  // ============================================
  // COMMENTS
  // ============================================
  await prisma.comment.createMany({
    data: [
      {
        content: 'Great introduction, very clear!',
        authorId: bob.id,
        postId: introPost.id,
      },
      {
        content: 'JSONB + GIN made our document queries much faster.',
        authorId: carol.id,
        postId: jsonbPost.id,
      },
      {
        content: 'Would love a follow-up on ranking with ts_rank.',
        authorId: bob.id,
        postId: introPost.id,
      },
    ],
  });

  console.log('✅ Created comments');
  console.log('🎉 Seeding completed!');
}

main()
  .catch((error) => {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
