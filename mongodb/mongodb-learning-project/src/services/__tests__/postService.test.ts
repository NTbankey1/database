import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { User } from '../../models/User.js';
import { Post } from '../../models/Post.js';
import { postService, CreatePostDto } from '../postService.js';

describe('PostService', () => {
  let mongoServer: MongoMemoryServer;
  let testUser: any;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Post.deleteMany({});

    // Tạo test user
    testUser = await User.create({
      email: 'test@example.com',
      username: 'testuser',
      password: 'password123',
      firstName: 'Test',
      lastName: 'User',
    });
  });

  describe('createPost', () => {
    it('nên tạo post mới thành công', async () => {
      const postData: CreatePostDto = {
        title: 'Test Post',
        content: 'This is a test post content with more than 50 characters to pass validation',
        author: testUser._id.toString(),
      };

      const post = await postService.createPost(postData);

      expect(post).toBeDefined();
      expect(post.title).toBe(postData.title);
      expect(post.author.toString()).toBe(testUser._id.toString());
    });

    it('nên throw error nếu author ID không hợp lệ', async () => {
      const postData: CreatePostDto = {
        title: 'Test Post',
        content: 'This is a test post content with more than 50 characters',
        author: 'invalid-id',
      };

      await expect(postService.createPost(postData)).rejects.toThrow();
    });
  });

  describe('getPostById', () => {
    it('nên trả về post với author populated', async () => {
      const post = await Post.create({
        title: 'Test Post',
        content: 'This is a test post content with more than 50 characters',
        author: testUser._id,
      });

      const foundPost = await postService.getPostById(post._id.toString());

      expect(foundPost).toBeDefined();
      expect(foundPost?.author).toBeDefined();
    });
  });

  describe('getPostsByAuthor', () => {
    it('nên trả về tất cả posts của author', async () => {
      await Post.create({
        title: 'Post 1',
        content: 'Content 1 with more than 50 characters to pass validation',
        author: testUser._id,
      });

      await Post.create({
        title: 'Post 2',
        content: 'Content 2 with more than 50 characters to pass validation',
        author: testUser._id,
      });

      const posts = await postService.getPostsByAuthor(testUser._id.toString());

      expect(posts.length).toBe(2);
    });
  });

  describe('incrementViews', () => {
    it('nên tăng views của post', async () => {
      const post = await Post.create({
        title: 'Test Post',
        content: 'This is a test post content with more than 50 characters',
        author: testUser._id,
        views: 10,
      });

      await postService.incrementViews(post._id.toString());

      const updatedPost = await Post.findById(post._id);
      expect(updatedPost?.views).toBe(11);
    });
  });
});

