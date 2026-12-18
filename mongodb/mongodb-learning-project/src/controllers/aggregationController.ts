import { Request, Response } from 'express';
import { aggregationService } from '../services/aggregationService.js';

/**
 * Aggregation Controller
 * 
 * Controller cho các endpoints sử dụng aggregation pipelines
 */
export class AggregationController {
  /**
   * GET /api/analytics/posts-by-author
   * Đếm số lượng posts theo author
   */
  async getPostCountByAuthor(_req: Request, res: Response): Promise<void> {
    try {
      const result = await aggregationService.getPostCountByAuthor();

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi lấy thống kê',
      });
    }
  }

  /**
   * GET /api/analytics/posts-with-authors
   * Lấy posts kèm thông tin author chi tiết
   */
  async getPostsWithAuthorDetails(_req: Request, res: Response): Promise<void> {
    try {
      const result = await aggregationService.getPostsWithAuthorDetails();

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi lấy dữ liệu',
      });
    }
  }

  /**
   * GET /api/analytics/post-statistics
   * Thống kê tổng quan về posts
   */
  async getPostStatistics(_req: Request, res: Response): Promise<void> {
    try {
      const result = await aggregationService.getPostStatistics();

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi lấy thống kê',
      });
    }
  }

  /**
   * GET /api/analytics/post-analytics
   * Phân tích đa chiều về posts
   */
  async getPostAnalytics(_req: Request, res: Response): Promise<void> {
    try {
      const result = await aggregationService.getPostAnalytics();

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi lấy phân tích',
      });
    }
  }

  /**
   * GET /api/analytics/posts-by-popularity
   * Phân loại posts theo độ phổ biến
   */
  async getPostsByPopularity(_req: Request, res: Response): Promise<void> {
    try {
      const result = await aggregationService.getPostsByPopularity();

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi lấy phân tích',
      });
    }
  }

  /**
   * GET /api/analytics/posts-by-time-range?days=30
   * Phân tích posts theo khoảng thời gian
   */
  async getPostsByTimeRange(req: Request, res: Response): Promise<void> {
    try {
      const days = parseInt(req.query.days as string) || 30;
      const result = await aggregationService.getPostsByTimeRange(days);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi lấy phân tích',
      });
    }
  }
}

export const aggregationController = new AggregationController();

