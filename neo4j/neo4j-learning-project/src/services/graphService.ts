import { getSession } from '../config/neo4j';
import { ContentRecommendation, Post, RecommendationResult, User } from '../types';

export class GraphService {
  /**
   * Create a new user
   */
  async createUser(user: User): Promise<User> {
    const session = getSession();
    try {
      const result = await session.run(
        `
        CREATE (u:User {
          id: $id,
          name: $name,
          email: $email,
          bio: $bio,
          createdAt: datetime($createdAt)
        })
        RETURN u
        `,
        {
          id: user.id,
          name: user.name,
          email: user.email,
          bio: user.bio || null,
          createdAt: user.createdAt.toISOString(),
        }
      );

      return result.records[0].get('u').properties as User;
    } finally {
      await session.close();
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(id: string): Promise<User | null> {
    const session = getSession();
    try {
      const result = await session.run(
        `
        MATCH (u:User {id: $id})
        RETURN u
        `,
        { id }
      );

      if (result.records.length === 0) {
        return null;
      }

      return result.records[0].get('u').properties as User;
    } finally {
      await session.close();
    }
  }

  /**
   * Create a post
   */
  async createPost(post: Post, authorId: string): Promise<Post> {
    const session = getSession();
    try {
      const result = await session.run(
        `
        MATCH (author:User {id: $authorId})
        CREATE (p:Post {
          id: $id,
          title: $title,
          content: $content,
          createdAt: datetime($createdAt)
        })
        CREATE (author)-[:AUTHORED]->(p)
        RETURN p
        `,
        {
          id: post.id,
          title: post.title,
          content: post.content,
          createdAt: post.createdAt.toISOString(),
          authorId,
        }
      );

      return result.records[0].get('p').properties as Post;
    } finally {
      await session.close();
    }
  }

  /**
   * Create FOLLOWS relationship
   */
  async followUser(followerId: string, followingId: string): Promise<void> {
    const session = getSession();
    try {
      await session.run(
        `
        MATCH (follower:User {id: $followerId})
        MATCH (following:User {id: $followingId})
        MERGE (follower)-[:FOLLOWS]->(following)
        `,
        { followerId, followingId }
      );
    } finally {
      await session.close();
    }
  }

  /**
   * Create LIKES relationship between user and post
   */
  async likePost(userId: string, postId: string): Promise<void> {
    const session = getSession();
    try {
      await session.run(
        `
        MATCH (u:User {id: $userId})
        MATCH (p:Post {id: $postId})
        MERGE (u)-[:LIKES]->(p)
        `,
        { userId, postId }
      );
    } finally {
      await session.close();
    }
  }

  /**
   * Get friend recommendations based on mutual friends
   */
  async getFriendRecommendations(userId: string, limit: number = 5): Promise<RecommendationResult[]> {
    const session = getSession();
    try {
      const result = await session.run(
        `
        MATCH (user:User {id: $userId})-[:FOLLOWS]->(friend:User)-[:FOLLOWS]->(recommendation:User)
        WHERE NOT (user)-[:FOLLOWS]->(recommendation) AND user <> recommendation
        WITH recommendation, COUNT(DISTINCT friend) AS mutualFriends
        RETURN recommendation, mutualFriends
        ORDER BY mutualFriends DESC
        LIMIT $limit
        `,
        { userId, limit }
      );

      return result.records.map((record) => ({
        user: record.get('recommendation').properties as User,
        mutualFriends: record.get('mutualFriends').toNumber(),
        score: record.get('mutualFriends').toNumber(),
      }));
    } finally {
      await session.close();
    }
  }

  /**
   * Get content recommendations based on what friends like
   */
  async getContentRecommendations(userId: string, limit: number = 5): Promise<ContentRecommendation[]> {
    const session = getSession();
    try {
      const result = await session.run(
        `
        MATCH (user:User {id: $userId})-[:FOLLOWS]->(friend:User)-[:LIKES]->(post:Post)
        WHERE NOT (user)-[:LIKES]->(post)
        MATCH (author:User)-[:AUTHORED]->(post)
        WITH post, author, COUNT(DISTINCT friend) AS friendsWhoLiked
        RETURN post, author, friendsWhoLiked
        ORDER BY friendsWhoLiked DESC
        LIMIT $limit
        `,
        { userId, limit }
      );

      return result.records.map((record) => ({
        post: record.get('post').properties as Post,
        author: record.get('author').properties as User,
        relevanceScore: record.get('friendsWhoLiked').toNumber(),
        reason: `${record.get('friendsWhoLiked').toNumber()} of your friends liked this`,
      }));
    } finally {
      await session.close();
    }
  }

  /**
   * Find shortest path between two users
   */
  async findShortestPath(userId1: string, userId2: string): Promise<any> {
    const session = getSession();
    try {
      const result = await session.run(
        `
        MATCH path = shortestPath(
          (user1:User {id: $userId1})-[:FOLLOWS*]-(user2:User {id: $userId2})
        )
        RETURN path, length(path) as pathLength
        `,
        { userId1, userId2 }
      );

      if (result.records.length === 0) {
        return null;
      }

      const path = result.records[0].get('path');
      const pathLength = result.records[0].get('pathLength').toNumber();

      return {
        path: path.segments.map((segment: any) => ({
          start: segment.start.properties,
          end: segment.end.properties,
          relationship: segment.relationship.type,
        })),
        length: pathLength,
      };
    } finally {
      await session.close();
    }
  }

  /**
   * Get user's social network (followers and following)
   */
  async getUserNetwork(userId: string): Promise<any> {
    const session = getSession();
    try {
      const result = await session.run(
        `
        MATCH (user:User {id: $userId})
        OPTIONAL MATCH (user)-[:FOLLOWS]->(following:User)
        OPTIONAL MATCH (follower:User)-[:FOLLOWS]->(user)
        RETURN 
          user,
          COLLECT(DISTINCT following) as following,
          COLLECT(DISTINCT follower) as followers
        `,
        { userId }
      );

      if (result.records.length === 0) {
        return null;
      }

      return {
        user: result.records[0].get('user').properties,
        following: result.records[0].get('following').map((u: any) => u.properties),
        followers: result.records[0].get('followers').map((u: any) => u.properties),
      };
    } finally {
      await session.close();
    }
  }

  /**
   * Get posts with authors
   */
  async getPosts(limit: number = 10): Promise<any[]> {
    const session = getSession();
    try {
      const result = await session.run(
        `
        MATCH (author:User)-[:AUTHORED]->(post:Post)
        RETURN post, author
        ORDER BY post.createdAt DESC
        LIMIT $limit
        `,
        { limit }
      );

      return result.records.map((record) => ({
        post: record.get('post').properties,
        author: record.get('author').properties,
      }));
    } finally {
      await session.close();
    }
  }

  /**
   * Delete user and all relationships
   */
  async deleteUser(userId: string): Promise<void> {
    const session = getSession();
    try {
      await session.run(
        `
        MATCH (u:User {id: $userId})
        DETACH DELETE u
        `,
        { userId }
      );
    } finally {
      await session.close();
    }
  }
}
