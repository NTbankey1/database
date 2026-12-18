import { IPost, Post } from '../models/Post.js';
import { Types } from 'mongoose';

export interface CreatePostDto {
  title: string;
  content: string;
  author: string; // User ID
  tags?: string[];
}

export interface UpdatePostDto {
  title?: string;
  content?: string;
  tags?: string[];
  isPublished?: boolean;
}

/**
 * Post Service với populate và aggregation examples
 */
export class PostService {
  /**
   * Tạo post mới
   */
  async createPost(data: CreatePostDto): Promise<IPost> {
    if (!Types.ObjectId.isValid(data.author)) {
      throw new Error('Author ID không hợp lệ');
    }

    const post = new Post({
      ...data,
      author: new Types.ObjectId(data.author),
    });

    await post.save();
    return post;
  }

  /**
   * Lấy tất cả posts với populate author
   * 
   * populate() được sử dụng để join documents từ collection khác
   * Tương tự như JOIN trong SQL
   */
  async getAllPosts(
    page: number = 1,
    limit: number = 10,
    isPublished?: boolean
  ): Promise<{ posts: IPost[]; total: number; page: number; totalPages: number }> {
    const skip = (page - 1) * limit;
    const query = isPublished !== undefined ? { isPublished } : {};

    const [posts, total] = await Promise.all([
      Post.find(query)
        .populate('author', 'username firstName lastName email') // Chỉ lấy các trường cần thiết
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Post.countDocuments(query),
    ]);

    return {
      posts,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Lấy post theo ID với populate
   */
  async getPostById(id: string): Promise<IPost | null> {
    if (!Types.ObjectId.isValid(id)) {
      throw new Error('ID không hợp lệ');
    }

    const post = await Post.findById(id).populate('author');
    return post;
  }

  /**
   * Lấy posts theo author với populate
   */
  async getPostsByAuthor(authorId: string): Promise<IPost[]> {
    if (!Types.ObjectId.isValid(authorId)) {
      throw new Error('Author ID không hợp lệ');
    }

    const posts = await Post.find({ author: authorId })
      .populate('author', 'username firstName lastName')
      .sort({ createdAt: -1 });

    return posts;
  }

  /**
   * Cập nhật post
   */
  async updatePost(id: string, data: UpdatePostDto): Promise<IPost | null> {
    if (!Types.ObjectId.isValid(id)) {
      throw new Error('ID không hợp lệ');
    }

    const post = await Post.findByIdAndUpdate(
      id,
      { $set: data },
      { new: true, runValidators: true }
    ).populate('author');

    return post;
  }

  /**
   * Xóa post
   */
  async deletePost(id: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(id)) {
      throw new Error('ID không hợp lệ');
    }

    const result = await Post.findByIdAndDelete(id);
    return !!result;
  }

  /**
   * Tăng views của post
   */
  async incrementViews(id: string): Promise<IPost | null> {
    if (!Types.ObjectId.isValid(id)) {
      throw new Error('ID không hợp lệ');
    }

    const post = await Post.findById(id);
    if (post) {
      await post.incrementViews();
    }
    return post;
  }

  /**
   * Tìm kiếm posts bằng text search
   */
  async searchPosts(searchTerm: string): Promise<IPost[]> {
    const posts = await Post.find({
      $text: { $search: searchTerm },
      isPublished: true,
    })
      .populate('author', 'username')
      .limit(20);

    return posts;
  }

  /**
   * Lấy posts phổ biến nhất
   */
  async getPopularPosts(limit: number = 10): Promise<IPost[]> {
    const posts = await Post.find({ isPublished: true })
      .sort({ views: -1, likes: -1 })
      .limit(limit)
      .populate('author', 'username firstName lastName');
    return posts;
  }
}

export const postService = new PostService();

