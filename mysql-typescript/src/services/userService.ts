import prisma from '../config/database';
import { User, Post } from '@prisma/client';

export interface CreateUserData {
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  password: string;
}

export interface UpdateUserData {
  email?: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  isActive?: boolean;
}

export interface UserWithPostCount extends User {
  postCount: number;
}

/**
 * User Service - CRUD operations và các truy vấn phức tạp
 * 
 * Giải thích các pattern được sử dụng:
 * 1. Type-safe với Prisma types
 * 2. Error handling rõ ràng
 * 3. Tối ưu queries để tránh N+1 problem
 */

export class UserService {
  /**
   * CREATE: Tạo user mới
   */
  async createUser(data: CreateUserData): Promise<User> {
    // Kiểm tra email và username đã tồn tại chưa (unique constraint)
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: data.email },
          { username: data.username },
        ],
      },
    });

    if (existingUser) {
      throw new Error(
        existingUser.email === data.email
          ? 'Email already exists'
          : 'Username already exists'
      );
    }

    return prisma.user.create({
      data,
    });
  }

  /**
   * READ: Lấy tất cả users với pagination
   */
  async getAllUsers(page: number = 1, limit: number = 10): Promise<User[]> {
    const skip = (page - 1) * limit;
    
    return prisma.user.findMany({
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  /**
   * READ: Lấy user theo ID
   */
  async getUserById(id: number): Promise<User | null> {
    return prisma.user.findUnique({
      where: { id },
    });
  }

  /**
   * READ: Lấy user theo email (sử dụng index)
   */
  async getUserByEmail(email: string): Promise<User | null> {
    // Query này sẽ sử dụng index idx_user_email để tăng tốc
    return prisma.user.findUnique({
      where: { email },
    });
  }

  /**
   * READ: Lấy user với posts (JOIN query)
   * Tránh N+1 problem bằng cách include posts trong một query
   */
  async getUserWithPosts(userId: number): Promise<User & { posts: Post[] } | null> {
    return prisma.user.findUnique({
      where: { id: userId },
      include: {
        posts: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });
  }

  /**
   * READ: Lấy users với số lượng posts (Aggregate với COUNT)
   * Sử dụng GROUP BY và COUNT để tính số posts của mỗi user
   */
  async getUsersWithPostCount(): Promise<UserWithPostCount[]> {
    // Sử dụng raw query để thực hiện GROUP BY và COUNT
    const usersWithCounts = await prisma.$queryRaw<
      Array<User & { postCount: bigint }>
    >`
      SELECT 
        u.*,
        COUNT(p.id) as postCount
      FROM users u
      LEFT JOIN posts p ON u.id = p.authorId
      GROUP BY u.id
      ORDER BY postCount DESC
    `;

    // Convert bigint to number (MySQL trả về COUNT như bigint)
    return usersWithCounts.map((user: User & { postCount: bigint }) => ({
      ...user,
      postCount: Number(user.postCount),
    }));
  }

  /**
   * READ: Lấy users active với số lượng posts > threshold
   * Ví dụ về truy vấn phức tạp với JOIN và HAVING
   */
  async getActiveUsersWithMinPosts(minPosts: number): Promise<UserWithPostCount[]> {
    const users = await prisma.$queryRaw<
      Array<User & { postCount: bigint }>
    >`
      SELECT 
        u.*,
        COUNT(p.id) as postCount
      FROM users u
      INNER JOIN posts p ON u.id = p.authorId
      WHERE u.isActive = true
      GROUP BY u.id
      HAVING COUNT(p.id) >= ${minPosts}
      ORDER BY postCount DESC
    `;

    return users.map((user: User & { postCount: bigint }) => ({
      ...user,
      postCount: Number(user.postCount),
    }));
  }

  /**
   * UPDATE: Cập nhật user
   */
  async updateUser(id: number, data: UpdateUserData): Promise<User> {
    // Kiểm tra user tồn tại
    const user = await this.getUserById(id);
    if (!user) {
      throw new Error('User not found');
    }

    // Kiểm tra email/username unique nếu có thay đổi
    if (data.email || data.username) {
      const existingUser = await prisma.user.findFirst({
        where: {
          AND: [
            { id: { not: id } },
            {
              OR: [
                data.email ? { email: data.email } : {},
                data.username ? { username: data.username } : {},
              ],
            },
          ],
        },
      });

      if (existingUser) {
        throw new Error('Email or username already exists');
      }
    }

    return prisma.user.update({
      where: { id },
      data,
    });
  }

  /**
   * DELETE: Xóa user
   * Với ON DELETE CASCADE, tất cả posts của user sẽ tự động bị xóa
   */
  async deleteUser(id: number): Promise<void> {
    const user = await this.getUserById(id);
    if (!user) {
      throw new Error('User not found');
    }

    await prisma.user.delete({
      where: { id },
    });
  }

  /**
   * AGGREGATE: Tính tổng số users
   */
  async getTotalUsers(): Promise<number> {
    return prisma.user.count();
  }

  /**
   * AGGREGATE: Tính tổng số active users
   */
  async getActiveUsersCount(): Promise<number> {
    return prisma.user.count({
      where: {
        isActive: true,
      },
    });
  }
}

export const userService = new UserService();

