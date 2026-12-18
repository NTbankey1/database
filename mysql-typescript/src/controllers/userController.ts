import { Request, Response } from 'express';
import { userService } from '../services/userService';

export class UserController {
  /**
   * POST /api/users
   * Tạo user mới
   */
  async createUser(req: Request, res: Response): Promise<void> {
    try {
      const { email, username, firstName, lastName, password } = req.body;

      if (!email || !username || !firstName || !lastName || !password) {
        res.status(400).json({
          error: 'Missing required fields: email, username, firstName, lastName, password',
        });
        return;
      }

      const user = await userService.createUser({
        email,
        username,
        firstName,
        lastName,
        password,
      });

      res.status(201).json({
        message: 'User created successfully',
        data: user,
      });
    } catch (error: any) {
      res.status(400).json({
        error: error.message || 'Failed to create user',
      });
    }
  }

  /**
   * GET /api/users
   * Lấy danh sách users với pagination
   */
  async getAllUsers(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      const users = await userService.getAllUsers(page, limit);
      const total = await userService.getTotalUsers();

      res.json({
        data: users,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to fetch users',
      });
    }
  }

  /**
   * GET /api/users/:id
   * Lấy user theo ID
   */
  async getUserById(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      const user = await userService.getUserById(id);

      if (!user) {
        res.status(404).json({
          error: 'User not found',
        });
        return;
      }

      res.json({
        data: user,
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to fetch user',
      });
    }
  }

  /**
   * GET /api/users/:id/posts
   * Lấy user với tất cả posts (JOIN query)
   */
  async getUserWithPosts(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      const user = await userService.getUserWithPosts(id);

      if (!user) {
        res.status(404).json({
          error: 'User not found',
        });
        return;
      }

      res.json({
        data: user,
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to fetch user with posts',
      });
    }
  }

  /**
   * GET /api/users/stats/post-count
   * Lấy users với số lượng posts (Aggregate với COUNT và GROUP BY)
   */
  async getUsersWithPostCount(_req: Request, res: Response): Promise<void> {
    try {
      const users = await userService.getUsersWithPostCount();

      res.json({
        data: users,
        message: 'Users with post count (using GROUP BY and COUNT)',
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to fetch users with post count',
      });
    }
  }

  /**
   * GET /api/users/stats/active-min-posts
   * Lấy active users có ít nhất N posts
   */
  async getActiveUsersWithMinPosts(req: Request, res: Response): Promise<void> {
    try {
      const minPosts = parseInt(req.query.minPosts as string) || 1;
      const users = await userService.getActiveUsersWithMinPosts(minPosts);

      res.json({
        data: users,
        message: `Active users with at least ${minPosts} posts`,
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to fetch active users',
      });
    }
  }

  /**
   * PUT /api/users/:id
   * Cập nhật user
   */
  async updateUser(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      const updateData = req.body;

      const user = await userService.updateUser(id, updateData);

      res.json({
        message: 'User updated successfully',
        data: user,
      });
    } catch (error: any) {
      const statusCode = error.message === 'User not found' ? 404 : 400;
      res.status(statusCode).json({
        error: error.message || 'Failed to update user',
      });
    }
  }

  /**
   * DELETE /api/users/:id
   * Xóa user (với ON DELETE CASCADE, posts sẽ tự động bị xóa)
   */
  async deleteUser(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      await userService.deleteUser(id);

      res.json({
        message: 'User deleted successfully',
      });
    } catch (error: any) {
      const statusCode = error.message === 'User not found' ? 404 : 500;
      res.status(statusCode).json({
        error: error.message || 'Failed to delete user',
      });
    }
  }

  /**
   * GET /api/users/stats/total
   * Lấy tổng số users (Aggregate COUNT)
   */
  async getTotalUsers(_req: Request, res: Response): Promise<void> {
    try {
      const total = await userService.getTotalUsers();
      const active = await userService.getActiveUsersCount();

      res.json({
        data: {
          total,
          active,
          inactive: total - active,
        },
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to fetch user stats',
      });
    }
  }
}

export const userController = new UserController();

