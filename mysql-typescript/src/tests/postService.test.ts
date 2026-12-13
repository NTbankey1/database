import { PostService } from '../services/postService';
import prisma from '../config/database';

// Mock Prisma Client
jest.mock('../config/database', () => ({
  __esModule: true,
  default: {
    post: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      updateMany: jest.fn(),
      deleteMany: jest.fn(),
      groupBy: jest.fn(),
      count: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
      delete: jest.fn(),
    },
    $queryRaw: jest.fn(),
    $transaction: jest.fn(),
  },
}));

describe('PostService', () => {
  let postService: PostService;

  beforeEach(() => {
    postService = new PostService();
    jest.clearAllMocks();
  });

  describe('createPost', () => {
    it('should create a new post successfully', async () => {
      const postData = {
        title: 'Test Post',
        content: 'This is a test post',
        authorId: 1,
        published: false,
      };

      const mockAuthor = {
        id: 1,
        email: 'author@example.com',
        username: 'author',
        firstName: 'Author',
        lastName: 'Name',
        password: 'password',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockPost = {
        id: 1,
        ...postData,
        viewCount: 0,
        likeCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockAuthor);
      (prisma.post.create as jest.Mock).mockResolvedValue(mockPost);

      const result = await postService.createPost(postData);

      expect(result).toEqual(mockPost);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(prisma.post.create).toHaveBeenCalled();
    });

    it('should throw error if author not found', async () => {
      const postData = {
        title: 'Test Post',
        content: 'This is a test post',
        authorId: 999,
      };

      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(postService.createPost(postData)).rejects.toThrow(
        'Author not found'
      );
    });
  });

  describe('getPostById', () => {
    it('should return post if found', async () => {
      const mockPost = {
        id: 1,
        title: 'Test Post',
        content: 'Content',
        authorId: 1,
        published: true,
        viewCount: 10,
        likeCount: 5,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prisma.post.findUnique as jest.Mock).mockResolvedValue(mockPost);

      const result = await postService.getPostById(1);

      expect(result).toEqual(mockPost);
      expect(prisma.post.findUnique).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('should return null if post not found', async () => {
      (prisma.post.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await postService.getPostById(999);

      expect(result).toBeNull();
    });
  });

  describe('getAllPosts', () => {
    it('should return paginated posts', async () => {
      const mockPosts = [
        {
          id: 1,
          title: 'Post 1',
          content: 'Content 1',
          authorId: 1,
          published: true,
          viewCount: 10,
          likeCount: 5,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 2,
          title: 'Post 2',
          content: 'Content 2',
          authorId: 1,
          published: false,
          viewCount: 5,
          likeCount: 2,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      (prisma.post.findMany as jest.Mock).mockResolvedValue(mockPosts);

      const result = await postService.getAllPosts(1, 10);

      expect(result).toEqual(mockPosts);
      expect(prisma.post.findMany).toHaveBeenCalledWith({
        skip: 0,
        take: 10,
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('incrementViewCount', () => {
    it('should increment view count', async () => {
      const mockPost = {
        id: 1,
        title: 'Test Post',
        content: 'Content',
        authorId: 1,
        published: true,
        viewCount: 10,
        likeCount: 5,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const updatedPost = {
        ...mockPost,
        viewCount: 11,
      };

      (prisma.post.update as jest.Mock).mockResolvedValue(updatedPost);

      const result = await postService.incrementViewCount(1);

      expect(result.viewCount).toBe(11);
      expect(prisma.post.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { viewCount: { increment: 1 } },
      });
    });
  });

  describe('createPostWithTransaction', () => {
    it('should create post using transaction', async () => {
      const postData = {
        title: 'Test Post',
        content: 'Content',
        authorId: 1,
      };

      const mockAuthor = {
        id: 1,
        email: 'author@example.com',
        username: 'author',
        firstName: 'Author',
        lastName: 'Name',
        password: 'password',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockPost = {
        id: 1,
        ...postData,
        published: false,
        viewCount: 0,
        likeCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Mock transaction callback
      (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
        const tx = {
          user: {
            findUnique: jest.fn().mockResolvedValue(mockAuthor),
          },
          post: {
            create: jest.fn().mockResolvedValue(mockPost),
          },
        };
        return callback(tx);
      });

      const result = await postService.createPostWithTransaction(postData);

      expect(result).toEqual(mockPost);
      expect(prisma.$transaction).toHaveBeenCalled();
    });

    it('should rollback transaction if author not found', async () => {
      const postData = {
        title: 'Test Post',
        content: 'Content',
        authorId: 999,
      };

      (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
        const tx = {
          user: {
            findUnique: jest.fn().mockResolvedValue(null),
          },
        };
        return callback(tx);
      });

      await expect(
        postService.createPostWithTransaction(postData)
      ).rejects.toThrow('Author not found');
    });
  });

  describe('getPostStats', () => {
    it('should return post statistics', async () => {
      const mockStats = [
        {
          totalPosts: BigInt(10),
          publishedPosts: BigInt(7),
          averageViews: 15.5,
          totalViews: BigInt(155),
          totalLikes: BigInt(50),
        },
      ];

      (prisma.$queryRaw as jest.Mock).mockResolvedValue(mockStats);

      const result = await postService.getPostStats();

      expect(result.totalPosts).toBe(10);
      expect(result.publishedPosts).toBe(7);
      expect(result.averageViews).toBe(15.5);
      expect(result.totalViews).toBe(155);
      expect(result.totalLikes).toBe(50);
    });
  });
});

