import { Request, Response } from 'express';
import {
  postService,
  CreatePostDto,
  UpdatePostDto,
} from '../services/postService.js';

/**
 * Post Controller
 */
export class PostController {
  /**
   * POST /api/posts
   * Tạo post mới
   */
  async createPost(req: Request, res: Response): Promise<void> {
    try {
      const postData: CreatePostDto = req.body;
      const post = await postService.createPost(postData);

      res.status(201).json({
        success: true,
        data: post,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Lỗi khi tạo post',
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
      const isPublished =
        req.query.isPublished !== undefined
          ? req.query.isPublished === 'true'
          : undefined;

      const result = await postService.getAllPosts(page, limit, isPublished);

      res.status(200).json({
        success: true,
        data: result.posts,
        pagination: {
          page: result.page,
          totalPages: result.totalPages,
          total: result.total,
          limit,
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi lấy danh sách posts',
      });
    }
  }

  /**
   * GET /api/posts/:id
   * Lấy post theo ID và tăng views
   */
  async getPostById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const post = await postService.getPostById(id);

      if (!post) {
        res.status(404).json({
          success: false,
          message: 'Post không tồn tại',
        });
        return;
      }

      // Tăng views khi xem post
      await postService.incrementViews(id);

      res.status(200).json({
        success: true,
        data: post,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Lỗi khi lấy post',
      });
    }
  }

  /**
   * GET /api/posts/author/:authorId
   * Lấy posts theo author
   */
  async getPostsByAuthor(req: Request, res: Response): Promise<void> {
    try {
      const { authorId } = req.params;
      const posts = await postService.getPostsByAuthor(authorId);

      res.status(200).json({
        success: true,
        data: posts,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Lỗi khi lấy posts',
      });
    }
  }

  /**
   * PUT /api/posts/:id
   * Cập nhật post
   */
  async updatePost(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updateData: UpdatePostDto = req.body;

      const post = await postService.updatePost(id, updateData);

      if (!post) {
        res.status(404).json({
          success: false,
          message: 'Post không tồn tại',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: post,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Lỗi khi cập nhật post',
      });
    }
  }

  /**
   * DELETE /api/posts/:id
   * Xóa post
   */
  async deletePost(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const deleted = await postService.deletePost(id);

      if (!deleted) {
        res.status(404).json({
          success: false,
          message: 'Post không tồn tại',
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Post đã được xóa thành công',
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Lỗi khi xóa post',
      });
    }
  }

  /**
   * GET /api/posts/search?q=searchTerm
   * Tìm kiếm posts
   */
  async searchPosts(req: Request, res: Response): Promise<void> {
    try {
      const searchTerm = req.query.q as string;

      if (!searchTerm) {
        res.status(400).json({
          success: false,
          message: 'Vui lòng nhập từ khóa tìm kiếm',
        });
        return;
      }

      const posts = await postService.searchPosts(searchTerm);

      res.status(200).json({
        success: true,
        data: posts,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi tìm kiếm posts',
      });
    }
  }

  /**
   * GET /api/posts/popular
   * Lấy posts phổ biến nhất
   */
  async getPopularPosts(req: Request, res: Response): Promise<void> {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const posts = await postService.getPopularPosts(limit);

      res.status(200).json({
        success: true,
        data: posts,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi lấy posts phổ biến',
      });
    }
  }
}

export const postController = new PostController();

