import prisma from '../config/database';
import { Post, User } from '@prisma/client';

export interface CreatePostData {
  title: string;
  content: string;
  authorId: number;
  published?: boolean;
}

export interface UpdatePostData {
  title?: string;
  content?: string;
  published?: boolean;
}

export type PostAuthorSummary = Pick<User, 'id' | 'username' | 'firstName' | 'lastName'> &
  Partial<Pick<User, 'email'>>;

export interface PostWithAuthor extends Post {
  author: PostAuthorSummary;
}

export interface PostStats {
  totalPosts: number;
  publishedPosts: number;
  averageViews: number;
  totalViews: number;
  totalLikes: number;
}

/**
 * Post Service - CRUD operations, JOIN queries, và Aggregate functions
 * 
 * Ví dụ về:
 * - JOIN queries để lấy post với author info
 * - Aggregate functions: COUNT, AVG, SUM
 * - GROUP BY để phân nhóm dữ liệu
 * - Transactions để đảm bảo tính toàn vẹn dữ liệu
 */

export class PostService {
  /**
   * CREATE: Tạo post mới
   */
  async createPost(data: CreatePostData): Promise<Post> {
    // Kiểm tra author tồn tại (foreign key constraint)
    const author = await prisma.user.findUnique({
      where: { id: data.authorId },
    });

    if (!author) {
      throw new Error('Author not found');
    }

    return prisma.post.create({
      data: {
        title: data.title,
        content: data.content,
        authorId: data.authorId,
        published: data.published ?? false,
      },
    });
  }

  /**
   * READ: Lấy tất cả posts với pagination
   */
  async getAllPosts(page: number = 1, limit: number = 10): Promise<Post[]> {
    const skip = (page - 1) * limit;
    
    return prisma.post.findMany({
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  /**
   * READ: Lấy post theo ID
   */
  async getPostById(id: number): Promise<Post | null> {
    return prisma.post.findUnique({
      where: { id },
    });
  }

  /**
   * READ: Lấy post với author info (JOIN query)
   * Tránh N+1 problem bằng cách include author trong một query
   */
  async getPostWithAuthor(postId: number): Promise<PostWithAuthor | null> {
    return prisma.post.findUnique({
      where: { id: postId },
      include: {
        author: true,
      },
    });
  }

  /**
   * READ: Lấy tất cả posts với author info (JOIN query)
   * Sử dụng include để JOIN trong một query thay vì nhiều queries riêng lẻ
   */
  async getAllPostsWithAuthors(page: number = 1, limit: number = 10): Promise<PostWithAuthor[]> {
    const skip = (page - 1) * limit;
    
    return prisma.post.findMany({
      skip,
      take: limit,
      include: {
        author: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  /**
   * READ: Lấy posts của một user cụ thể
   */
  async getPostsByAuthor(authorId: number): Promise<Post[]> {
    return prisma.post.findMany({
      where: {
        authorId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  /**
   * READ: Lấy published posts với author info
   */
  async getPublishedPostsWithAuthors(): Promise<PostWithAuthor[]> {
    return prisma.post.findMany({
      where: {
        published: true,
      },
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
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  /**
   * AGGREGATE: Thống kê posts theo author (GROUP BY)
   * Sử dụng GROUP BY để nhóm posts theo author và tính số lượng
   */
  async getPostCountByAuthor(): Promise<Array<{ authorId: number; count: number; author: User }>> {
    const results = await prisma.post.groupBy({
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

    // Lấy thông tin author cho mỗi group
    const postsWithAuthors = await Promise.all(
      results.map(async (result) => {
        const author = await prisma.user.findUnique({
          where: { id: result.authorId },
        });
        return {
          authorId: result.authorId,
          count: result._count.id,
          author: author!,
        };
      })
    );

    return postsWithAuthors;
  }

  /**
   * AGGREGATE: Tính toán thống kê tổng hợp
   * Sử dụng COUNT, AVG, SUM để tính toán
   */
  async getPostStats(): Promise<PostStats> {
    // Sử dụng raw query để tính toán nhiều aggregate functions cùng lúc
    const stats = await prisma.$queryRaw<Array<{
      totalPosts: bigint;
      publishedPosts: bigint;
      averageViews: number;
      totalViews: bigint;
      totalLikes: bigint;
    }>>`
      SELECT 
        COUNT(*) as totalPosts,
        SUM(CASE WHEN published = true THEN 1 ELSE 0 END) as publishedPosts,
        AVG(viewCount) as averageViews,
        SUM(viewCount) as totalViews,
        SUM(likeCount) as totalLikes
      FROM posts
    `;

    const stat = stats[0];
    return {
      totalPosts: Number(stat.totalPosts),
      publishedPosts: Number(stat.publishedPosts),
      averageViews: Number(stat.averageViews),
      totalViews: Number(stat.totalViews),
      totalLikes: Number(stat.totalLikes),
    };
  }

  /**
   * AGGREGATE: Thống kê views và likes theo author (GROUP BY với SUM)
   */
  async getAuthorStats(): Promise<Array<{
    authorId: number;
    author: User;
    postCount: number;
    totalViews: number;
    totalLikes: number;
    averageViews: number;
  }>> {
    const stats = await prisma.$queryRaw<Array<{
      authorId: number;
      postCount: bigint;
      totalViews: bigint;
      totalLikes: bigint;
      averageViews: number;
    }>>`
      SELECT 
        authorId,
        COUNT(*) as postCount,
        SUM(viewCount) as totalViews,
        SUM(likeCount) as totalLikes,
        AVG(viewCount) as averageViews
      FROM posts
      GROUP BY authorId
      ORDER BY totalViews DESC
    `;

    // Lấy thông tin author
    const statsWithAuthors = await Promise.all(
      stats.map(async (stat) => {
        const author = await prisma.user.findUnique({
          where: { id: stat.authorId },
        });
        return {
          authorId: stat.authorId,
          author: author!,
          postCount: Number(stat.postCount),
          totalViews: Number(stat.totalViews),
          totalLikes: Number(stat.totalLikes),
          averageViews: Number(stat.averageViews),
        };
      })
    );

    return statsWithAuthors;
  }

  /**
   * UPDATE: Cập nhật post
   */
  async updatePost(id: number, data: UpdatePostData): Promise<Post> {
    const post = await this.getPostById(id);
    if (!post) {
      throw new Error('Post not found');
    }

    return prisma.post.update({
      where: { id },
      data,
    });
  }

  /**
   * UPDATE: Tăng view count (ví dụ về update với increment)
   */
  async incrementViewCount(id: number): Promise<Post> {
    return prisma.post.update({
      where: { id },
      data: {
        viewCount: {
          increment: 1,
        },
      },
    });
  }

  /**
   * UPDATE: Tăng like count
   */
  async incrementLikeCount(id: number): Promise<Post> {
    return prisma.post.update({
      where: { id },
      data: {
        likeCount: {
          increment: 1,
        },
      },
    });
  }

  /**
   * DELETE: Xóa post
   */
  async deletePost(id: number): Promise<void> {
    const post = await this.getPostById(id);
    if (!post) {
      throw new Error('Post not found');
    }

    await prisma.post.delete({
      where: { id },
    });
  }

  /**
   * TRANSACTION: Tạo post và cập nhật user stats trong một transaction
   * Đảm bảo tính toàn vẹn dữ liệu: nếu một operation fail, tất cả sẽ rollback
   */
  async createPostWithTransaction(data: CreatePostData): Promise<Post> {
    return prisma.$transaction(async (tx) => {
      // Kiểm tra author tồn tại
      const author = await tx.user.findUnique({
        where: { id: data.authorId },
      });

      if (!author) {
        throw new Error('Author not found');
      }

      // Tạo post
      const post = await tx.post.create({
        data: {
          title: data.title,
          content: data.content,
          authorId: data.authorId,
          published: data.published ?? false,
        },
      });

      // Nếu có lỗi ở đây, cả transaction sẽ rollback
      // Ví dụ: có thể thêm logic khác như gửi notification, update cache, etc.

      return post;
    });
  }

  /**
   * TRANSACTION: Xóa user và tất cả posts của user đó
   * Với ON DELETE CASCADE, posts sẽ tự động bị xóa, nhưng đây là ví dụ về transaction
   */
  async deleteUserAndPosts(userId: number): Promise<void> {
    await prisma.$transaction(async (tx) => {
      // Xóa tất cả posts của user
      await tx.post.deleteMany({
        where: {
          authorId: userId,
        },
      });

      // Xóa user
      await tx.user.delete({
        where: {
          id: userId,
        },
      });
    });
  }

  /**
   * TRANSACTION: Transfer posts từ user này sang user khác
   * Ví dụ thực tế về việc sử dụng transaction để đảm bảo tính nhất quán
   */
  async transferPosts(fromUserId: number, toUserId: number): Promise<number> {
    return prisma.$transaction(async (tx) => {
      // Kiểm tra cả hai users đều tồn tại
      const [fromUser, toUser] = await Promise.all([
        tx.user.findUnique({ where: { id: fromUserId } }),
        tx.user.findUnique({ where: { id: toUserId } }),
      ]);

      if (!fromUser || !toUser) {
        throw new Error('One or both users not found');
      }

      // Đếm số posts sẽ được transfer
      const postCount = await tx.post.count({
        where: { authorId: fromUserId },
      });

      // Transfer posts
      await tx.post.updateMany({
        where: {
          authorId: fromUserId,
        },
        data: {
          authorId: toUserId,
        },
      });

      return postCount;
    });
  }
}

export const postService = new PostService();

