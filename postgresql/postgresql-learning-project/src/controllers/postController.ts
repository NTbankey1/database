import { Request, Response } from 'express';
import prisma from '../config/database';

export class PostController {
  async createPost(req: Request, res: Response): Promise<void> {
    try {
      const { title, content, authorId, tags, metadata, published } = req.body;

      const post = await prisma.post.create({
        data: {
          title,
          content,
          slug: title.toLowerCase().replace(/\s+/g, '-'),
          authorId,
          tags: tags || [],
          metadata: metadata || {},
          published: published || false,
          publishedAt: published ? new Date() : null,
        },
      });

      res.status(201).json({
        message: 'Post created successfully',
        data: post,
      });
    } catch (error: any) {
      res.status(400).json({
        error: error.message || 'Failed to create post',
      });
    }
  }

  async getAllPosts(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const skip = (page - 1) * limit;

      const [posts, total] = await Promise.all([
        prisma.post.findMany({
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            author: {
              select: {
                id: true,
                username: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        }),
        prisma.post.count(),
      ]);

      res.json({
        data: posts,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to fetch posts',
      });
    }
  }

  async getPostById(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      const post = await prisma.post.findUnique({
        where: { id },
        include: {
          author: true,
          comments: {
            include: {
              author: {
                select: {
                  id: true,
                  username: true,
                },
              },
            },
          },
        },
      });

      if (!post) {
        res.status(404).json({ error: 'Post not found' });
        return;
      }

      res.json({ data: post });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to fetch post',
      });
    }
  }

  async updatePost(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      const updateData = req.body;

      const post = await prisma.post.update({
        where: { id },
        data: updateData,
      });

      res.json({
        message: 'Post updated successfully',
        data: post,
      });
    } catch (error: any) {
      res.status(400).json({
        error: error.message || 'Failed to update post',
      });
    }
  }

  async deletePost(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      await prisma.post.delete({
        where: { id },
      });

      res.json({ message: 'Post deleted successfully' });
    } catch (error: any) {
      res.status(400).json({
        error: error.message || 'Failed to delete post',
      });
    }
  }
}

export const postController = new PostController();

