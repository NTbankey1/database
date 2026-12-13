import { PrismaClient } from '@prisma/client';

// Singleton pattern để đảm bảo chỉ có một instance PrismaClient
// Tránh tạo quá nhiều connections trong development với hot-reload
let prisma: PrismaClient;

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

if (process.env.NODE_ENV === 'production') {
  prisma = new PrismaClient({
    log: ['error', 'warn'],
  });
} else {
  if (!global.__prisma) {
    global.__prisma = new PrismaClient({
      log: ['query', 'error', 'warn'],
    });
  }
  prisma = global.__prisma;
}

// Connection pooling được quản lý tự động bởi Prisma
// Prisma sử dụng connection pool để tối ưu hiệu năng
export default prisma;

// Helper function để kiểm tra kết nối database
export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    console.error('Database connection failed:', error);
    return false;
  }
}

// Helper function để disconnect database (dùng khi shutdown app)
export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}

