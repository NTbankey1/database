import { IUser, User } from '../models/User.js';
import { Types } from 'mongoose';

export interface CreateUserDto {
  email: string;
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  age?: number;
  bio?: string;
}

export interface UpdateUserDto {
  firstName?: string;
  lastName?: string;
  age?: number;
  bio?: string;
  isActive?: boolean;
}

/**
 * User Service
 * 
 * Service layer chứa business logic và database operations
 * Tách biệt khỏi controller để dễ test và tái sử dụng
 */
export class UserService {
  /**
   * Tạo user mới
   */
  async createUser(data: CreateUserDto): Promise<IUser> {
    try {
      // Kiểm tra email đã tồn tại chưa
      const existingUser = await User.findOne({
        $or: [{ email: data.email }, { username: data.username }],
      });

      if (existingUser) {
        throw new Error('Email hoặc username đã tồn tại');
      }

      const user = new User(data);
      await user.save();
      return user;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Lấy tất cả users với pagination
   */
  async getAllUsers(
    page: number = 1,
    limit: number = 10,
    isActive?: boolean
  ): Promise<{ users: IUser[]; total: number; page: number; totalPages: number }> {
    const skip = (page - 1) * limit;
    const query = isActive !== undefined ? { isActive } : {};

    const [users, total] = await Promise.all([
      User.find(query)
        .select('-password') // Loại bỏ password khỏi kết quả
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(), // Trả về plain object thay vì Mongoose document
      User.countDocuments(query),
    ]);

    return {
      users: users as unknown as IUser[],
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Lấy user theo ID
   */
  async getUserById(id: string): Promise<IUser | null> {
    if (!Types.ObjectId.isValid(id)) {
      throw new Error('ID không hợp lệ');
    }

    const user = await User.findById(id).select('-password');
    return user;
  }

  /**
   * Lấy user theo email
   */
  async getUserByEmail(email: string): Promise<IUser | null> {
    const user = await User.findOne({ email: email.toLowerCase() });
    return user;
  }

  /**
   * Lấy user theo username
   */
  async getUserByUsername(username: string): Promise<IUser | null> {
    const user = await User.findOne({ username }).select('-password');
    return user;
  }

  /**
   * Cập nhật user
   */
  async updateUser(id: string, data: UpdateUserDto): Promise<IUser | null> {
    if (!Types.ObjectId.isValid(id)) {
      throw new Error('ID không hợp lệ');
    }

    const user = await User.findByIdAndUpdate(
      id,
      { $set: data },
      { new: true, runValidators: true } // new: true trả về document sau khi update
    ).select('-password');

    return user;
  }

  /**
   * Xóa user (soft delete bằng cách set isActive = false)
   */
  async deleteUser(id: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(id)) {
      throw new Error('ID không hợp lệ');
    }

    const result = await User.findByIdAndUpdate(id, { isActive: false });
    return !!result;
  }

  /**
   * Xóa user vĩnh viễn
   */
  async hardDeleteUser(id: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(id)) {
      throw new Error('ID không hợp lệ');
    }

    const result = await User.findByIdAndDelete(id);
    return !!result;
  }

  /**
   * Tìm kiếm users bằng text search
   */
  async searchUsers(searchTerm: string): Promise<IUser[]> {
    const users = await User.find({
      $text: { $search: searchTerm },
    })
      .select('-password')
      .limit(20);

    return users;
  }
}

export const userService = new UserService();

