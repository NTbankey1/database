import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { IUser } from './User.js';

/**
 * Interface cho Post Document
 */
export interface IPost extends Document {
  title: string;
  content: string;
  author: Types.ObjectId | IUser;
  tags: string[];
  views: number;
  likes: number;
  isPublished: boolean;
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  // Virtual fields
  excerpt: string;
  readingTime: number;
  // Methods
  incrementViews(): Promise<void>;
  toggleLike(): Promise<void>;
}

/**
 * Post Schema với relationships và validation
 */
const postSchema = new Schema<IPost>(
  {
    title: {
      type: String,
      required: [true, 'Title là bắt buộc'],
      trim: true,
      minlength: [5, 'Title phải có ít nhất 5 ký tự'],
      maxlength: [200, 'Title không được vượt quá 200 ký tự'],
      index: true, // Index cho title để tìm kiếm nhanh
    },
    content: {
      type: String,
      required: [true, 'Content là bắt buộc'],
      minlength: [50, 'Content phải có ít nhất 50 ký tự'],
    },
    // Reference đến User collection (One-to-Many relationship)
    author: {
      type: Schema.Types.ObjectId,
      ref: 'User', // Tên của model được reference
      required: [true, 'Author là bắt buộc'],
      index: true,
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: function (tags: string[]) {
          return tags.length <= 10; // Tối đa 10 tags
        },
        message: 'Không được có quá 10 tags',
      },
    },
    views: {
      type: Number,
      default: 0,
      min: 0,
    },
    likes: {
      type: Number,
      default: 0,
      min: 0,
    },
    isPublished: {
      type: Boolean,
      default: false,
      index: true,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

/**
 * Indexes cho Post
 */
// Compound index: Tìm kiếm posts đã publish theo author
postSchema.index({ author: 1, isPublished: 1 });

// Compound index: Sắp xếp posts theo views và publishedAt
postSchema.index({ views: -1, publishedAt: -1 });

// Text index: Tìm kiếm full-text trong title và content
postSchema.index({ title: 'text', content: 'text' });

// Index cho tags (array field)
postSchema.index({ tags: 1 });

/**
 * Virtuals
 */
// Tạo excerpt từ content (150 ký tự đầu)
postSchema.virtual('excerpt').get(function (this: IPost) {
  if (this.content.length <= 150) {
    return this.content;
  }
  return this.content.substring(0, 150) + '...';
});

// Tính toán thời gian đọc (giả sử 200 từ/phút)
postSchema.virtual('readingTime').get(function (this: IPost) {
  const wordsPerMinute = 200;
  const wordCount = this.content.split(/\s+/).length;
  return Math.ceil(wordCount / wordsPerMinute);
});

/**
 * Instance Methods
 */
postSchema.methods.incrementViews = async function (this: IPost) {
  this.views += 1;
  await this.save();
};

postSchema.methods.toggleLike = async function (this: IPost) {
  this.likes += 1;
  await this.save();
};

/**
 * Static Methods
 */
postSchema.statics.findPublished = function () {
  return this.find({ isPublished: true });
};

postSchema.statics.findByAuthor = function (authorId: Types.ObjectId) {
  return this.find({ author: authorId });
};

postSchema.statics.findPopular = function (limit: number = 10) {
  return this.find({ isPublished: true })
    .sort({ views: -1, likes: -1 })
    .limit(limit);
};

/**
 * Pre-save hook: Tự động set publishedAt khi publish
 */
postSchema.pre('save', function (next) {
  if (this.isModified('isPublished') && this.isPublished && !this.publishedAt) {
    this.publishedAt = new Date();
  }
  next();
});

/**
 * Post-delete hook: Có thể dùng để cleanup dữ liệu liên quan
 * (Mongoose 8 bỏ middleware 'remove' — dùng 'deleteOne' / 'findOneAndDelete')
 */
postSchema.post('findOneAndDelete', function (doc) {
  if (doc) {
    console.log(`Post "${doc.title}" đã được xóa`);
    // Có thể xóa comments liên quan ở đây
  }
});

export const Post: Model<IPost> = mongoose.model<IPost>('Post', postSchema);

