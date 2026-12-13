import { Request, Response } from 'express';
import { userService, CreateUserDto, UpdateUserDto } from '../services/userService.js';

/**
 * User Controller
 * 
 * Controller xử lý HTTP requests và responses
 * Gọi service layer để thực hiện business logic
 */
export class UserController {
  /**
   * POST /api/users
   * Tạo user mới
   */
  async createUser(req: Request, res: Response): Promise<void> {
    try {
      const userData: CreateUserDto = req.body;
      const user = await userService.createUser(userData);

      res.status(201).json({
        success: true,
        data: user.getPublicProfile(),
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Lỗi khi tạo user',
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
      const isActive =
        req.query.isActive !== undefined
          ? req.query.isActive === 'true'
          : undefined;

      const result = await userService.getAllUsers(page, limit, isActive);

      res.status(200).json({
        success: true,
        data: result.users,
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
        message: error.message || 'Lỗi khi lấy danh sách users',
      });
    }
  }

  /**
   * GET /api/users/:id
   * Lấy user theo ID
   */
  async getUserById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const user = await userService.getUserById(id);

      if (!user) {
        res.status(404).json({
          success: false,
          message: 'User không tồn tại',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: user.getPublicProfile(),
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Lỗi khi lấy user',
      });
    }
  }

  /**
   * GET /api/users/username/:username
   * Lấy user theo username
   */
  async getUserByUsername(req: Request, res: Response): Promise<void> {
    try {
      const { username } = req.params;
      const user = await userService.getUserByUsername(username);

      if (!user) {
        res.status(404).json({
          success: false,
          message: 'User không tồn tại',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: user.getPublicProfile(),
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi lấy user',
      });
    }
  }

  /**
   * PUT /api/users/:id
   * Cập nhật user
   */
  async updateUser(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updateData: UpdateUserDto = req.body;

      const user = await userService.updateUser(id, updateData);

      if (!user) {
        res.status(404).json({
          success: false,
          message: 'User không tồn tại',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: user.getPublicProfile(),
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Lỗi khi cập nhật user',
      });
    }
  }

  /**
   * DELETE /api/users/:id
   * Xóa user (soft delete)
   */
  async deleteUser(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const deleted = await userService.deleteUser(id);

      if (!deleted) {
        res.status(404).json({
          success: false,
          message: 'User không tồn tại',
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'User đã được xóa thành công',
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || 'Lỗi khi xóa user',
      });
    }
  }

  /**
   * GET /api/users/search?q=searchTerm
   * Tìm kiếm users
   */
  async searchUsers(req: Request, res: Response): Promise<void> {
    try {
      const searchTerm = req.query.q as string;

      if (!searchTerm) {
        res.status(400).json({
          success: false,
          message: 'Vui lòng nhập từ khóa tìm kiếm',
        });
        return;
      }

      const users = await userService.searchUsers(searchTerm);

      res.status(200).json({
        success: true,
        data: users.map((user) => user.getPublicProfile()),
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message || 'Lỗi khi tìm kiếm users',
      });
    }
  }
}

export const userController = new UserController();

