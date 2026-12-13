import { Request, Response } from 'express';
import prisma from '../config/database';

export class UserController {
  async createUser(req: Request, res: Response): Promise<void> {
    try {
      const { email, username, firstName, lastName, password, tags, metadata } = req.body;

      const user = await prisma.user.create({
        data: {
          email,
          username,
          firstName,
          lastName,
          password,
          tags: tags || [],
          metadata: metadata || {},
        },
      });

      res.status(201).json({
        message: 'User created successfully',
        data: user,
      });
    } catch (error: any) {
      res.status(400).json({
        error: error.message || 'Failed to create user',
      });
    }
  }

  async getAllUsers(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const skip = (page - 1) * limit;

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
        }),
        prisma.user.count(),
      ]);

      res.json({
        data: users,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to fetch users',
      });
    }
  }

  async getUserById(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      const user = await prisma.user.findUnique({
        where: { id },
        include: {
          posts: true,
          profile: true,
        },
      });

      if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      res.json({ data: user });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Failed to fetch user',
      });
    }
  }

  async updateUser(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      const updateData = req.body;

      const user = await prisma.user.update({
        where: { id },
        data: updateData,
      });

      res.json({
        message: 'User updated successfully',
        data: user,
      });
    } catch (error: any) {
      res.status(400).json({
        error: error.message || 'Failed to update user',
      });
    }
  }

  async deleteUser(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      await prisma.user.delete({
        where: { id },
      });

      res.json({ message: 'User deleted successfully' });
    } catch (error: any) {
      res.status(400).json({
        error: error.message || 'Failed to delete user',
      });
    }
  }
}

export const userController = new UserController();

