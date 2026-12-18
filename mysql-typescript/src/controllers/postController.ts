import { Request, Response } from 'express';
import { postService } from '../services/postService';

export class PostController {
  /**
   * POST /api/posts
   * Tạo post mới
   */
  async createPost(req: Request, res: Response): Promise<void> {
    try {
      const { title, content, authorId, published } = req.body;

      if (!title || !content || !authorId) {
        res.status(400).json({
          error: 'Missing required fields: title, content, authorId',
        });
        return;
      }

      const post = await postService.createPost({
        title,
        content,
        authorId: parseInt(authorId),
        published: published ?? false,
      });

      res.status(201).json({
        message: 'Post created successfully',
        data: post,
      });
    } catch (error: any) {
      res.status(400).json({
        error: error.message || 'Failed to create post',
      });
    }
  }

  /**
   * GET /api/posts
   * Lấy danh sách posts với pagination
   */
  async getAllPosts(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      const posts = await postService.getAllPosts(page, limit);

      res.json({
        data: posts,
        pagination: {
          page,
          limit,
        },
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to fetch posts',
      });
    }
  }

  /**
   * GET /api/posts/with-authors
   * Lấy posts với author info (JOIN query)
   */
  async getAllPostsWithAuthors(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      const posts = await postService.getAllPostsWithAuthors(page, limit);

      res.json({
        data: posts,
        message: 'Posts with authors (using JOIN)',
        pagination: {
          page,
          limit,
        },
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to fetch posts with authors',
      });
    }
  }

  /**
   * GET /api/posts/published
   * Lấy published posts với author info
   */
  async getPublishedPosts(_req: Request, res: Response): Promise<void> {
    try {
      const posts = await postService.getPublishedPostsWithAuthors();

      res.json({
        data: posts,
        message: 'Published posts with authors',
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to fetch published posts',
      });
    }
  }

  /**
   * GET /api/posts/:id
   * Lấy post theo ID
   */
  async getPostById(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      const post = await postService.getPostById(id);

      if (!post) {
        res.status(404).json({
          error: 'Post not found',
        });
        return;
      }

      res.json({
        data: post,
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to fetch post',
      });
    }
  }

  /**
   * GET /api/posts/:id/with-author
   * Lấy post với author info (JOIN query)
   */
  async getPostWithAuthor(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      const post = await postService.getPostWithAuthor(id);

      if (!post) {
        res.status(404).json({
          error: 'Post not found',
        });
        return;
      }

      res.json({
        data: post,
        message: 'Post with author (using JOIN)',
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to fetch post with author',
      });
    }
  }

  /**
   * GET /api/posts/author/:authorId
   * Lấy posts của một author cụ thể
   */
  async getPostsByAuthor(req: Request, res: Response): Promise<void> {
    try {
      const authorId = parseInt(req.params.authorId);
      const posts = await postService.getPostsByAuthor(authorId);

      res.json({
        data: posts,
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to fetch posts by author',
      });
    }
  }

  /**
   * GET /api/posts/stats/by-author
   * Thống kê posts theo author (GROUP BY)
   */
  async getPostCountByAuthor(_req: Request, res: Response): Promise<void> {
    try {
      const stats = await postService.getPostCountByAuthor();

      res.json({
        data: stats,
        message: 'Post count by author (using GROUP BY)',
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to fetch post stats by author',
      });
    }
  }

  /**
   * GET /api/posts/stats/overview
   * Thống kê tổng hợp posts (COUNT, AVG, SUM)
   */
  async getPostStats(_req: Request, res: Response): Promise<void> {
    try {
      const stats = await postService.getPostStats();

      res.json({
        data: stats,
        message: 'Post statistics (using COUNT, AVG, SUM)',
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to fetch post stats',
      });
    }
  }

  /**
   * GET /api/posts/stats/author-stats
   * Thống kê views và likes theo author (GROUP BY với SUM và AVG)
   */
  async getAuthorStats(_req: Request, res: Response): Promise<void> {
    try {
      const stats = await postService.getAuthorStats();

      res.json({
        data: stats,
        message: 'Author statistics (using GROUP BY, SUM, AVG)',
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to fetch author stats',
      });
    }
  }

  /**
   * PUT /api/posts/:id
   * Cập nhật post
   */
  async updatePost(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      const updateData = req.body;

      const post = await postService.updatePost(id, updateData);

      res.json({
        message: 'Post updated successfully',
        data: post,
      });
    } catch (error: any) {
      const statusCode = error.message === 'Post not found' ? 404 : 400;
      res.status(statusCode).json({
        error: error.message || 'Failed to update post',
      });
    }
  }

  /**
   * POST /api/posts/:id/view
   * Tăng view count
   */
  async incrementViewCount(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      const post = await postService.incrementViewCount(id);

      res.json({
        message: 'View count incremented',
        data: post,
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to increment view count',
      });
    }
  }

  /**
   * POST /api/posts/:id/like
   * Tăng like count
   */
  async incrementLikeCount(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      const post = await postService.incrementLikeCount(id);

      res.json({
        message: 'Like count incremented',
        data: post,
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to increment like count',
      });
    }
  }

  /**
   * DELETE /api/posts/:id
   * Xóa post
   */
  async deletePost(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      await postService.deletePost(id);

      res.json({
        message: 'Post deleted successfully',
      });
    } catch (error: any) {
      const statusCode = error.message === 'Post not found' ? 404 : 500;
      res.status(statusCode).json({
        error: error.message || 'Failed to delete post',
      });
    }
  }

  /**
   * POST /api/posts/transaction/create
   * Tạo post sử dụng transaction
   */
  async createPostWithTransaction(req: Request, res: Response): Promise<void> {
    try {
      const { title, content, authorId, published } = req.body;

      if (!title || !content || !authorId) {
        res.status(400).json({
          error: 'Missing required fields: title, content, authorId',
        });
        return;
      }

      const post = await postService.createPostWithTransaction({
        title,
        content,
        authorId: parseInt(authorId),
        published: published ?? false,
      });

      res.status(201).json({
        message: 'Post created successfully using transaction',
        data: post,
      });
    } catch (error: any) {
      res.status(400).json({
        error: error.message || 'Failed to create post with transaction',
      });
    }
  }

  /**
   * POST /api/posts/transaction/transfer
   * Transfer posts từ user này sang user khác (Transaction example)
   */
  async transferPosts(req: Request, res: Response): Promise<void> {
    try {
      const { fromUserId, toUserId } = req.body;

      if (!fromUserId || !toUserId) {
        res.status(400).json({
          error: 'Missing required fields: fromUserId, toUserId',
        });
        return;
      }

      const postCount = await postService.transferPosts(
        parseInt(fromUserId),
        parseInt(toUserId)
      );

      res.json({
        message: 'Posts transferred successfully',
        data: {
          transferredPosts: postCount,
        },
      });
    } catch (error: any) {
      res.status(400).json({
        error: error.message || 'Failed to transfer posts',
      });
    }
  }
}

export const postController = new PostController();

