import { redis } from '../config/redis';

/**
 * Cache Service
 * 
 * Các use cases của Redis caching:
 * 1. Cache database queries
 * 2. Cache API responses
 * 3. Session storage
 * 4. Rate limiting
 * 5. Real-time leaderboards
 */

export class CacheService {
  /**
   * SET: Lưu giá trị với TTL (Time To Live)
   */
  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await redis.setex(key, ttlSeconds, value);
    } else {
      await redis.set(key, value);
    }
  }

  /**
   * GET: Lấy giá trị
   */
  async get(key: string): Promise<string | null> {
    return await redis.get(key);
  }

  /**
   * DELETE: Xóa key
   */
  async delete(key: string): Promise<void> {
    await redis.del(key);
  }

  /**
   * EXISTS: Kiểm tra key có tồn tại không
   */
  async exists(key: string): Promise<boolean> {
    const result = await redis.exists(key);
    return result === 1;
  }

  /**
   * TTL: Lấy thời gian còn lại của key
   */
  async getTTL(key: string): Promise<number> {
    return await redis.ttl(key);
  }

  /**
   * SET với JSON value
   */
  async setJSON<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    const jsonString = JSON.stringify(value);
    await this.set(key, jsonString, ttlSeconds);
  }

  /**
   * GET với JSON value
   */
  async getJSON<T>(key: string): Promise<T | null> {
    const value = await this.get(key);
    if (!value) return null;
    try {
      return JSON.parse(value) as T;
    } catch {
      return null;
    }
  }

  /**
   * INCR: Tăng giá trị (dùng cho counters, rate limiting)
   */
  async increment(key: string): Promise<number> {
    return await redis.incr(key);
  }

  /**
   * INCRBY: Tăng giá trị theo số lượng
   */
  async incrementBy(key: string, amount: number): Promise<number> {
    return await redis.incrby(key, amount);
  }

  /**
   * DECR: Giảm giá trị
   */
  async decrement(key: string): Promise<number> {
    return await redis.decr(key);
  }

  /**
   * HASH: Lưu object dạng hash
   */
  async hset(key: string, field: string, value: string): Promise<void> {
    await redis.hset(key, field, value);
  }

  async hget(key: string, field: string): Promise<string | null> {
    return await redis.hget(key, field);
  }

  async hgetall(key: string): Promise<Record<string, string>> {
    return await redis.hgetall(key);
  }

  /**
   * LIST: Lưu danh sách
   */
  async lpush(key: string, ...values: string[]): Promise<number> {
    return await redis.lpush(key, ...values);
  }

  async rpush(key: string, ...values: string[]): Promise<number> {
    return await redis.rpush(key, ...values);
  }

  async lrange(key: string, start: number, stop: number): Promise<string[]> {
    return await redis.lrange(key, start, stop);
  }

  /**
   * SET: Lưu tập hợp (unique values)
   */
  async sadd(key: string, ...members: string[]): Promise<number> {
    return await redis.sadd(key, ...members);
  }

  async smembers(key: string): Promise<string[]> {
    return await redis.smembers(key);
  }

  async sismember(key: string, member: string): Promise<boolean> {
    const result = await redis.sismember(key, member);
    return result === 1;
  }

  /**
   * SORTED SET: Lưu tập hợp có điểm số (leaderboards)
   */
  async zadd(key: string, score: number, member: string): Promise<number> {
    return await redis.zadd(key, score, member);
  }

  async zrange(key: string, start: number, stop: number, withScores = false): Promise<string[]> {
    if (withScores) {
      return await redis.zrange(key, start, stop, 'WITHSCORES');
    }
    return await redis.zrange(key, start, stop);
  }

  async zrevrange(key: string, start: number, stop: number, withScores = false): Promise<string[]> {
    if (withScores) {
      return await redis.zrevrange(key, start, stop, 'WITHSCORES');
    }
    return await redis.zrevrange(key, start, stop);
  }

  /**
   * PUB/SUB: Publish message
   */
  async publish(channel: string, message: string): Promise<number> {
    return await redis.publish(channel, message);
  }
}

export const cacheService = new CacheService();

