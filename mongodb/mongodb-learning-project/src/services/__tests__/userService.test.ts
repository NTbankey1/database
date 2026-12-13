import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { User } from '../../models/User.js';
import { userService, CreateUserDto } from '../userService.js';

/**
 * Unit Tests cho UserService
 * 
 * Sử dụng MongoDB Memory Server để test mà không cần MongoDB thật
 */

describe('UserService', () => {
  let mongoServer: MongoMemoryServer;

  beforeAll(async () => {
    // Khởi động MongoDB Memory Server
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    // Xóa tất cả users trước mỗi test
    await User.deleteMany({});
  });

  describe('createUser', () => {
    it('nên tạo user mới thành công', async () => {
      const userData: CreateUserDto = {
        email: 'test@example.com',
        username: 'testuser',
        password: 'password123',
        firstName: 'Test',
        lastName: 'User',
      };

      const user = await userService.createUser(userData);

      expect(user).toBeDefined();
      expect(user.email).toBe(userData.email);
      expect(user.username).toBe(userData.username);
      expect(user.firstName).toBe(userData.firstName);
    });

    it('nên throw error nếu email đã tồn tại', async () => {
      const userData: CreateUserDto = {
        email: 'test@example.com',
        username: 'testuser',
        password: 'password123',
        firstName: 'Test',
        lastName: 'User',
      };

      await userService.createUser(userData);

      await expect(userService.createUser(userData)).rejects.toThrow();
    });

    it('nên throw error nếu username đã tồn tại', async () => {
      const userData1: CreateUserDto = {
        email: 'test1@example.com',
        username: 'testuser',
        password: 'password123',
        firstName: 'Test',
        lastName: 'User',
      };

      const userData2: CreateUserDto = {
        email: 'test2@example.com',
        username: 'testuser', // Trùng username
        password: 'password123',
        firstName: 'Test',
        lastName: 'User',
      };

      await userService.createUser(userData1);
      await expect(userService.createUser(userData2)).rejects.toThrow();
    });
  });

  describe('getUserById', () => {
    it('nên trả về user nếu tồn tại', async () => {
      const userData: CreateUserDto = {
        email: 'test@example.com',
        username: 'testuser',
        password: 'password123',
        firstName: 'Test',
        lastName: 'User',
      };

      const createdUser = await userService.createUser(userData);
      const foundUser = await userService.getUserById(createdUser._id.toString());

      expect(foundUser).toBeDefined();
      expect(foundUser?._id.toString()).toBe(createdUser._id.toString());
    });

    it('nên trả về null nếu user không tồn tại', async () => {
      const fakeId = new mongoose.Types.ObjectId().toString();
      const user = await userService.getUserById(fakeId);

      expect(user).toBeNull();
    });

    it('nên throw error nếu ID không hợp lệ', async () => {
      await expect(userService.getUserById('invalid-id')).rejects.toThrow();
    });
  });

  describe('getAllUsers', () => {
    it('nên trả về danh sách users với pagination', async () => {
      // Tạo 15 users
      for (let i = 0; i < 15; i++) {
        await userService.createUser({
          email: `test${i}@example.com`,
          username: `testuser${i}`,
          password: 'password123',
          firstName: 'Test',
          lastName: 'User',
        });
      }

      const result = await userService.getAllUsers(1, 10);

      expect(result.users.length).toBe(10);
      expect(result.total).toBe(15);
      expect(result.page).toBe(1);
      expect(result.totalPages).toBe(2);
    });

    it('nên filter theo isActive', async () => {
      const user1 = await userService.createUser({
        email: 'active@example.com',
        username: 'activeuser',
        password: 'password123',
        firstName: 'Active',
        lastName: 'User',
      });

      const user2 = await userService.createUser({
        email: 'inactive@example.com',
        username: 'inactiveuser',
        password: 'password123',
        firstName: 'Inactive',
        lastName: 'User',
      });

      await userService.updateUser(user2._id.toString(), { isActive: false });

      const activeUsers = await userService.getAllUsers(1, 10, true);
      expect(activeUsers.users.length).toBe(1);
      expect(activeUsers.users[0]._id.toString()).toBe(user1._id.toString());
    });
  });

  describe('updateUser', () => {
    it('nên cập nhật user thành công', async () => {
      const user = await userService.createUser({
        email: 'test@example.com',
        username: 'testuser',
        password: 'password123',
        firstName: 'Test',
        lastName: 'User',
      });

      const updatedUser = await userService.updateUser(user._id.toString(), {
        firstName: 'Updated',
        bio: 'New bio',
      });

      expect(updatedUser?.firstName).toBe('Updated');
      expect(updatedUser?.bio).toBe('New bio');
    });
  });

  describe('deleteUser', () => {
    it('nên soft delete user (set isActive = false)', async () => {
      const user = await userService.createUser({
        email: 'test@example.com',
        username: 'testuser',
        password: 'password123',
        firstName: 'Test',
        lastName: 'User',
      });

      const deleted = await userService.deleteUser(user._id.toString());
      expect(deleted).toBe(true);

      const foundUser = await userService.getUserById(user._id.toString());
      expect(foundUser?.isActive).toBe(false);
    });
  });
});

