import { Post } from '../models/Post.js';
import { User } from '../models/User.js';
import { Types } from 'mongoose';

/**
 * Aggregation Service
 * 
 * Chứa các ví dụ về aggregation pipelines từ cơ bản đến nâng cao
 * 
 * Aggregation Pipeline là một framework để xử lý documents trong MongoDB
 * Tương tự như GROUP BY, JOIN, và các operations phức tạp trong SQL
 */

export class AggregationService {
  /**
   * VÍ DỤ 1: Aggregation Pipeline Cơ Bản
   * 
   * Đếm số lượng posts theo author và sắp xếp theo số lượng giảm dần
   */
  async getPostCountByAuthor(): Promise<
    Array<{ author: Types.ObjectId; count: number }>
  > {
    const result = await Post.aggregate([
      // Stage 1: Match - Lọc documents (tương tự WHERE trong SQL)
      {
        $match: {
          isPublished: true,
        },
      },
      // Stage 2: Group - Nhóm documents theo author và đếm (tương tự GROUP BY)
      {
        $group: {
          _id: '$author', // Nhóm theo author
          count: { $sum: 1 }, // Đếm số documents trong mỗi nhóm
        },
      },
      // Stage 3: Sort - Sắp xếp theo count giảm dần
      {
        $sort: { count: -1 },
      },
      // Stage 4: Project - Đổi tên trường _id thành author
      {
        $project: {
          _id: 0,
          author: '$_id',
          count: 1,
        },
      },
    ]);

    return result;
  }

  /**
   * VÍ DỤ 2: Aggregation với Lookup (JOIN)
   * 
   * Lấy posts kèm thông tin author chi tiết
   */
  async getPostsWithAuthorDetails(): Promise<any[]> {
    const result = await Post.aggregate([
      {
        $match: {
          isPublished: true,
        },
      },
      // Lookup - Join với User collection (tương tự LEFT JOIN trong SQL)
      {
        $lookup: {
          from: 'users', // Tên collection (MongoDB tự động lowercase và thêm 's')
          localField: 'author', // Trường trong Post collection
          foreignField: '_id', // Trường trong User collection
          as: 'authorDetails', // Tên trường chứa kết quả join
        },
      },
      // Unwind - Chuyển array thành object (vì lookup trả về array)
      {
        $unwind: {
          path: '$authorDetails',
          preserveNullAndEmptyArrays: true, // Giữ lại posts không có author
        },
      },
      // Project - Chọn các trường cần thiết
      {
        $project: {
          title: 1,
          content: 1,
          views: 1,
          likes: 1,
          'authorDetails.username': 1,
          'authorDetails.firstName': 1,
          'authorDetails.lastName': 1,
        },
      },
      {
        $limit: 10,
      },
    ]);

    return result;
  }

  /**
   * VÍ DỤ 3: Aggregation Nâng Cao - Thống kê Posts
   * 
   * Tính toán các thống kê chi tiết về posts
   */
  async getPostStatistics(): Promise<any> {
    const result = await Post.aggregate([
      {
        $match: {
          isPublished: true,
        },
      },
      {
        $group: {
          _id: null,
          // Tổng số posts
          totalPosts: { $sum: 1 },
          // Tổng views
          totalViews: { $sum: '$views' },
          // Tổng likes
          totalLikes: { $sum: '$likes' },
          // Views trung bình
          avgViews: { $avg: '$views' },
          // Likes trung bình
          avgLikes: { $avg: '$likes' },
          // Post có nhiều views nhất
          maxViews: { $max: '$views' },
          // Post có nhiều likes nhất
          maxLikes: { $max: '$likes' },
        },
      },
      {
        $project: {
          _id: 0,
          totalPosts: 1,
          totalViews: 1,
          totalLikes: 1,
          avgViews: { $round: ['$avgViews', 2] },
          avgLikes: { $round: ['$avgLikes', 2] },
          maxViews: 1,
          maxLikes: 1,
        },
      },
    ]);

    return result[0] || {};
  }

  /**
   * VÍ DỤ 4: Aggregation với Facet - Phân tích đa chiều
   * 
   * Facet cho phép chạy nhiều pipelines song song trên cùng một input
   */
  async getPostAnalytics(): Promise<any> {
    const result = await Post.aggregate([
      {
        $facet: {
          // Pipeline 1: Thống kê theo tags
          tagsStats: [
            {
              $unwind: '$tags', // Tách mỗi tag thành một document riêng
            },
            {
              $group: {
                _id: '$tags',
                count: { $sum: 1 },
              },
            },
            {
              $sort: { count: -1 },
            },
            {
              $limit: 10,
            },
          ],
          // Pipeline 2: Thống kê theo tháng
          monthlyStats: [
            {
              $group: {
                _id: {
                  year: { $year: '$publishedAt' },
                  month: { $month: '$publishedAt' },
                },
                count: { $sum: 1 },
                avgViews: { $avg: '$views' },
              },
            },
            {
              $sort: { '_id.year': -1, '_id.month': -1 },
            },
          ],
          // Pipeline 3: Top authors
          topAuthors: [
            {
              $group: {
                _id: '$author',
                postCount: { $sum: 1 },
                totalViews: { $sum: '$views' },
                totalLikes: { $sum: '$likes' },
              },
            },
            {
              $sort: { totalViews: -1 },
            },
            {
              $limit: 5,
            },
            {
              $lookup: {
                from: 'users',
                localField: '_id',
                foreignField: '_id',
                as: 'authorInfo',
              },
            },
            {
              $unwind: '$authorInfo',
            },
            {
              $project: {
                _id: 0,
                authorId: '$_id',
                username: '$authorInfo.username',
                postCount: 1,
                totalViews: 1,
                totalLikes: 1,
              },
            },
          ],
        },
      },
    ]);

    return result[0];
  }

  /**
   * VÍ DỤ 5: Aggregation với AddFields và Conditional Logic
   * 
   * Phân loại posts theo độ phổ biến
   */
  async getPostsByPopularity(): Promise<any[]> {
    const result = await Post.aggregate([
      {
        $match: {
          isPublished: true,
        },
      },
      // AddFields - Thêm trường mới dựa trên tính toán
      {
        $addFields: {
          popularityScore: {
            $add: [
              { $multiply: ['$views', 1] },
              { $multiply: ['$likes', 10] },
            ],
          },
        },
      },
      // AddFields với conditional logic
      {
        $addFields: {
          popularityCategory: {
            $cond: {
              if: { $gte: ['$popularityScore', 1000] },
              then: 'Very Popular',
              else: {
                $cond: {
                  if: { $gte: ['$popularityScore', 500] },
                  then: 'Popular',
                  else: {
                    $cond: {
                      if: { $gte: ['$popularityScore', 100] },
                      then: 'Moderate',
                      else: 'Low',
                    },
                  },
                },
              },
            },
          },
        },
      },
      {
        $group: {
          _id: '$popularityCategory',
          count: { $sum: 1 },
          avgScore: { $avg: '$popularityScore' },
        },
      },
      {
        $sort: { avgScore: -1 },
      },
    ]);

    return result;
  }

  /**
   * VÍ DỤ 6: Aggregation với Date Operations
   * 
   * Phân tích posts theo khoảng thời gian
   */
  async getPostsByTimeRange(days: number = 30): Promise<any[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const result = await Post.aggregate([
      {
        $match: {
          isPublished: true,
          publishedAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$publishedAt',
            },
          },
          count: { $sum: 1 },
          totalViews: { $sum: '$views' },
          totalLikes: { $sum: '$likes' },
        },
      },
      {
        $sort: { _id: -1 },
      },
    ]);

    return result;
  }
}

export const aggregationService = new AggregationService();

