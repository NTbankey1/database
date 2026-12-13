import { Router, Request, Response } from 'express';
import { cacheService } from '../services/cacheService';

const router = Router();

// Basic operations
router.post('/set', async (req: Request, res: Response) => {
  try {
    const { key, value, ttl } = req.body;
    await cacheService.set(key, value, ttl);
    res.json({ message: 'Key set successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/get/:key', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    const value = await cacheService.get(key);
    res.json({ key, value });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/delete/:key', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    await cacheService.delete(key);
    res.json({ message: 'Key deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// JSON operations
router.post('/json/set', async (req: Request, res: Response) => {
  try {
    const { key, value, ttl } = req.body;
    await cacheService.setJSON(key, value, ttl);
    res.json({ message: 'JSON set successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/json/get/:key', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    const value = await cacheService.getJSON(key);
    res.json({ key, value });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Counter operations
router.post('/counter/increment/:key', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    const value = await cacheService.increment(key);
    res.json({ key, value });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Hash operations
router.post('/hash/set', async (req: Request, res: Response) => {
  try {
    const { key, field, value } = req.body;
    await cacheService.hset(key, field, value);
    res.json({ message: 'Hash field set successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/hash/get/:key/:field', async (req: Request, res: Response) => {
  try {
    const { key, field } = req.params;
    const value = await cacheService.hget(key, field);
    res.json({ key, field, value });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/hash/getall/:key', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    const value = await cacheService.hgetall(key);
    res.json({ key, value });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Sorted Set operations (Leaderboard)
router.post('/leaderboard/add', async (req: Request, res: Response) => {
  try {
    const { key, member, score } = req.body;
    await cacheService.zadd(key, score, member);
    res.json({ message: 'Member added to leaderboard' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/leaderboard/:key', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    const limit = parseInt(req.query.limit as string) || 10;
    const members = await cacheService.zrevrange(key, 0, limit - 1, true);
    res.json({ key, leaderboard: members });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

