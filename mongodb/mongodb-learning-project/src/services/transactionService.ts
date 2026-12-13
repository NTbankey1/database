import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Post } from '../models/Post.js';
import { Types } from 'mongoose';

/**
 * Transaction Service
 * 
 * Transactions trong MongoDB đảm bảo ACID properties khi thực hiện nhiều operations
 * 
 * YÊU CẦU: MongoDB phải chạy ở chế độ Replica Set hoặc Sharded Cluster
 * 
 * Để chạy MongoDB với Replica Set local:
 * 1. Khởi động MongoDB với --replSet rs0
 * 2. Kết nối và chạy: rs.initiate()
 * 
 * Hoặc sử dụng MongoDB Atlas (đã có replica set sẵn)
 */

export class TransactionService {
  /**
   * VÍ DỤ 1: Transaction Cơ Bản
   * 
   * Tạo user và post đầu tiên của user đó trong một transaction
   * Nếu một trong hai operations fail, cả hai đều được rollback
   */
  async createUserWithFirstPost(
    userData: {
      email: string;
      username: string;
      password: string;
      firstName: string;
      lastName: string;
    },
    postData: {
      title: string;
      content: string;
    }
  ): Promise<{ user: any; post: any }> {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Tạo user trong transaction
      const user = new User(userData);
      await user.save({ session });

      // Tạo post với author là user vừa tạo
      const post = new Post({
        ...postData,
        author: user._id,
        isPublished: true,
      });
      await post.save({ session });

      // Commit transaction - tất cả changes sẽ được lưu
      await session.commitTransaction();

      return { user, post };
    } catch (error) {
      // Rollback transaction - tất cả changes sẽ bị hủy
      await session.abortTransaction();
      throw error;
    } finally {
      // Đóng session
      session.endSession();
    }
  }

  /**
   * VÍ DỤ 2: Transaction với Multiple Operations
   * 
   * Xóa user và tất cả posts của user đó trong một transaction
   */
  async deleteUserAndPosts(userId: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(userId)) {
      throw new Error('User ID không hợp lệ');
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Xóa tất cả posts của user
      const deletePostsResult = await Post.deleteMany(
        { author: userId },
        { session }
      );

      // Xóa user
      const deleteUserResult = await User.findByIdAndDelete(userId, {
        session,
      });

      if (!deleteUserResult) {
        throw new Error('User không tồn tại');
      }

      await session.commitTransaction();

      console.log(
        `Đã xóa user và ${deletePostsResult.deletedCount} posts trong transaction`
      );

      return true;
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  /**
   * VÍ DỤ 3: Transaction với Conditional Logic
   * 
   * Transfer "likes" từ một post sang post khác (ví dụ: merge posts)
   */
  async transferLikes(
    fromPostId: string,
    toPostId: string
  ): Promise<{ fromPost: any; toPost: any }> {
    if (
      !Types.ObjectId.isValid(fromPostId) ||
      !Types.ObjectId.isValid(toPostId)
    ) {
      throw new Error('Post ID không hợp lệ');
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Lấy post nguồn
      const fromPost = await Post.findById(fromPostId).session(session);
      if (!fromPost) {
        throw new Error('Post nguồn không tồn tại');
      }

      // Lấy post đích
      const toPost = await Post.findById(toPostId).session(session);
      if (!toPost) {
        throw new Error('Post đích không tồn tại');
      }

      // Transfer likes
      const likesToTransfer = fromPost.likes;
      toPost.likes += likesToTransfer;
      fromPost.likes = 0;

      // Lưu cả hai posts
      await fromPost.save({ session });
      await toPost.save({ session });

      await session.commitTransaction();

      return { fromPost, toPost };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  /**
   * VÍ DỤ 4: Transaction với Retry Logic
   * 
   * Retry transaction nếu gặp lỗi transient (tạm thời)
   */
  async createUserWithRetry(
    userData: {
      email: string;
      username: string;
      password: string;
      firstName: string;
      lastName: string;
    },
    maxRetries: number = 3
  ): Promise<any> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      const session = await mongoose.startSession();
      session.startTransaction();

      try {
        const user = new User(userData);
        await user.save({ session });

        await session.commitTransaction();
        session.endSession();

        return user;
      } catch (error: any) {
        await session.abortTransaction();
        session.endSession();

        lastError = error;

        // Chỉ retry nếu là lỗi transient (ví dụ: WriteConflict)
        if (
          error.code === 11000 || // Duplicate key
          error.codeName === 'WriteConflict'
        ) {
          if (attempt < maxRetries) {
            // Wait một chút trước khi retry
            await new Promise((resolve) =>
              setTimeout(resolve, 100 * attempt)
            );
            continue;
          }
        }

        // Nếu không phải lỗi transient, throw ngay
        throw error;
      }
    }

    throw lastError || new Error('Transaction failed after retries');
  }
}

export const transactionService = new TransactionService();

