import mongoose from 'mongoose';
import { config } from './config.js';

/**
 * Kết nối MongoDB sử dụng Mongoose
 * 
 * Lý do chọn Mongoose:
 * 1. Schema validation: Đảm bảo dữ liệu nhất quán với validation rules
 * 2. Middleware: Hooks (pre/post save, pre/post remove) để xử lý logic phức tạp
 * 3. Virtuals: Tính toán các trường ảo không lưu trong DB
 * 4. Population: Dễ dàng join documents từ collections khác
 * 5. TypeScript support: Type safety tốt hơn với @types/mongoose
 * 6. Query builder: API dễ sử dụng hơn native driver
 * 
 * Native driver phù hợp khi:
 * - Cần performance tối đa (ít overhead)
 * - Làm việc với raw MongoDB operations
 * - Không cần schema validation
 */

class Database {
  private static instance: Database;
  private isConnected: boolean = false;

  private constructor() {}

  static getInstance(): Database {
    if (!Database.instance) {
      Database.instance = new Database();
    }
    return Database.instance;
  }

  async connect(): Promise<void> {
    if (this.isConnected) {
      console.log('MongoDB đã được kết nối');
      return;
    }

    try {
      // Cấu hình Mongoose
      mongoose.set('strictQuery', true);

      // Kết nối với options tối ưu
      await mongoose.connect(config.mongodb.uri, {
        maxPoolSize: config.mongodb.maxPoolSize,
        serverSelectionTimeoutMS: config.mongodb.serverSelectionTimeoutMS,
        // Tự động reconnect khi mất kết nối
        retryWrites: true,
        w: 'majority',
      });

      this.isConnected = true;
      console.log('✅ Kết nối MongoDB thành công');

      // Xử lý events
      mongoose.connection.on('error', (error) => {
        console.error('❌ Lỗi kết nối MongoDB:', error);
        this.isConnected = false;
      });

      mongoose.connection.on('disconnected', () => {
        console.warn('⚠️  MongoDB đã ngắt kết nối');
        this.isConnected = false;
      });

      mongoose.connection.on('reconnected', () => {
        console.log('🔄 MongoDB đã kết nối lại');
        this.isConnected = true;
      });
    } catch (error) {
      console.error('❌ Không thể kết nối MongoDB:', error);
      this.isConnected = false;
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (!this.isConnected) {
      return;
    }

    try {
      await mongoose.disconnect();
      this.isConnected = false;
      console.log('✅ Đã ngắt kết nối MongoDB');
    } catch (error) {
      console.error('❌ Lỗi khi ngắt kết nối MongoDB:', error);
      throw error;
    }
  }

  getConnectionStatus(): boolean {
    return this.isConnected;
  }
}

export const db = Database.getInstance();

