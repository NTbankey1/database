import { Request, Response } from 'express';
import { GraphService } from '../services/graphService';
import { Post, User } from '../types';

const graphService = new GraphService();

export class GraphController {
  async createUser(req: Request, res: Response): Promise<void> {
    try {
      const user: User = req.body;
      user.createdAt = new Date();

      const created = await graphService.createUser(user);
      res.status(201).json(created);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getUser(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const user = await graphService.getUserById(id);

      if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      res.json(user);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async createPost(req: Request, res: Response): Promise<void> {
    try {
      const { authorId, ...postData } = req.body;
      const post: Post = {
        ...postData,
        createdAt: new Date(),
      };

      const created = await graphService.createPost(post, authorId);
      res.status(201).json(created);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async followUser(req: Request, res: Response): Promise<void> {
    try {
      const { followerId, followingId } = req.body;
      await graphService.followUser(followerId, followingId);
      res.json({ message: 'Follow relationship created' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async likePost(req: Request, res: Response): Promise<void> {
    try {
      const { userId, postId } = req.body;
      await graphService.likePost(userId, postId);
      res.json({ message: 'Like relationship created' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getFriendRecommendations(req: Request, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const limit = parseInt(req.query.limit as string) || 5;

      const recommendations = await graphService.getFriendRecommendations(userId, limit);
      res.json(recommendations);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getContentRecommendations(req: Request, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const limit = parseInt(req.query.limit as string) || 5;

      const recommendations = await graphService.getContentRecommendations(userId, limit);
      res.json(recommendations);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async findShortestPath(req: Request, res: Response): Promise<void> {
    try {
      const { userId1, userId2 } = req.query;

      if (!userId1 || !userId2) {
        res.status(400).json({ error: 'Both userId1 and userId2 are required' });
        return;
      }

      const path = await graphService.findShortestPath(userId1 as string, userId2 as string);

      if (!path) {
        res.status(404).json({ error: 'No path found between users' });
        return;
      }

      res.json(path);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getUserNetwork(req: Request, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const network = await graphService.getUserNetwork(userId);

      if (!network) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      res.json(network);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getPosts(req: Request, res: Response): Promise<void> {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const posts = await graphService.getPosts(limit);
      res.json(posts);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async deleteUser(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      await graphService.deleteUser(id);
      res.json({ message: 'User deleted successfully' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}
