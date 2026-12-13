import mongoose, { Schema, Document, Model } from 'mongoose';

/**
 * Interface cho User Document
 */
export interface IUser extends Document {
  email: string;
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  age?: number;
  bio?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  // Virtual fields
  fullName: string;
  // Methods
  getPublicProfile(): Partial<IUser>;
}

/**
 * User Schema với validation và indexes
 * 
 * Schema Validation:
 * - required: Bắt buộc phải có giá trị
 * - min/max: Giới hạn độ dài hoặc giá trị
 * - enum: Chỉ cho phép các giá trị trong danh sách
 * - match: Regex pattern validation
 * - validate: Custom validation function
 * - unique: Đảm bảo giá trị duy nhất (tạo index)
 */
const userSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: [true, 'Email là bắt buộc'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Email không hợp lệ',
      ],
      index: true, // Tạo index cho email để tìm kiếm nhanh
    },
    username: {
      type: String,
      required: [true, 'Username là bắt buộc'],
      unique: true,
      trim: true,
      minlength: [3, 'Username phải có ít nhất 3 ký tự'],
      maxlength: [30, 'Username không được vượt quá 30 ký tự'],
      match: [/^[a-zA-Z0-9_]+$/, 'Username chỉ chứa chữ cái, số và dấu gạch dưới'],
      index: true,
    },
    password: {
      type: String,
      required: [true, 'Password là bắt buộc'],
      minlength: [6, 'Password phải có ít nhất 6 ký tự'],
      select: false, // Không trả về password trong query mặc định
    },
    firstName: {
      type: String,
      required: [true, 'First name là bắt buộc'],
      trim: true,
      maxlength: [50, 'First name không được vượt quá 50 ký tự'],
    },
    lastName: {
      type: String,
      required: [true, 'Last name là bắt buộc'],
      trim: true,
      maxlength: [50, 'Last name không được vượt quá 50 ký tự'],
    },
    age: {
      type: Number,
      min: [0, 'Tuổi không thể âm'],
      max: [150, 'Tuổi không hợp lệ'],
      validate: {
        validator: function (value: number) {
          return Number.isInteger(value);
        },
        message: 'Tuổi phải là số nguyên',
      },
    },
    bio: {
      type: String,
      maxlength: [500, 'Bio không được vượt quá 500 ký tự'],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true, // Index cho trường boolean để filter nhanh
    },
  },
  {
    timestamps: true, // Tự động thêm createdAt và updatedAt
    toJSON: { virtuals: true }, // Bao gồm virtuals khi convert sang JSON
    toObject: { virtuals: true },
  }
);

/**
 * Indexes
 * 
 * Single field indexes: Đã được định nghĩa trong schema (email, username, isActive)
 * 
 * Compound indexes: Index trên nhiều trường để tối ưu queries phức tạp
 */
// Index cho tìm kiếm user theo email và isActive
userSchema.index({ email: 1, isActive: 1 });

// Index cho tìm kiếm user theo username và isActive
userSchema.index({ username: 1, isActive: 1 });

// Text index cho tìm kiếm full-text trong firstName và lastName
userSchema.index({ firstName: 'text', lastName: 'text' });

/**
 * Virtuals
 * 
 * Virtuals là các trường không được lưu trong database nhưng có thể được tính toán
 * từ các trường khác. Chúng rất hữu ích cho việc format dữ liệu hoặc tính toán.
 */
userSchema.virtual('fullName').get(function (this: IUser) {
  return `${this.firstName} ${this.lastName}`;
});

/**
 * Instance Methods
 * 
 * Methods được định nghĩa trên schema và có thể được gọi trên document instance
 */
userSchema.methods.getPublicProfile = function (this: IUser): Partial<IUser> {
  return {
    _id: this._id,
    email: this.email,
    username: this.username,
    firstName: this.firstName,
    lastName: this.lastName,
    fullName: this.fullName,
    bio: this.bio,
    isActive: this.isActive,
    createdAt: this.createdAt,
  };
};

/**
 * Static Methods
 * 
 * Static methods được định nghĩa trên Model, không phải instance
 */
userSchema.statics.findByEmail = function (email: string) {
  return this.findOne({ email: email.toLowerCase() });
};

userSchema.statics.findActiveUsers = function () {
  return this.find({ isActive: true });
};

/**
 * Pre/Post Hooks (Middleware)
 * 
 * Hooks cho phép thực thi code trước hoặc sau các operations như save, remove, etc.
 */
// Pre-save hook: Hash password trước khi lưu (ví dụ)
userSchema.pre('save', async function (next) {
  // Chỉ hash password nếu password được thay đổi
  if (!this.isModified('password')) {
    return next();
  }
  // Trong thực tế, bạn sẽ hash password ở đây
  // this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Post-save hook: Log sau khi save
userSchema.post('save', function (doc, next) {
  console.log(`User ${doc.username} đã được lưu`);
  next();
});

export const User: Model<IUser> = mongoose.model<IUser>('User', userSchema);

