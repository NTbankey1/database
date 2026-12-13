export interface User {
  id: string;
  name: string;
  email: string;
  bio?: string;
  createdAt: Date;
}

export interface Post {
  id: string;
  title: string;
  content: string;
  createdAt: Date;
}

export interface Relationship {
  type: string;
  properties?: Record<string, any>;
}

export interface RecommendationResult {
  user: User;
  mutualFriends: number;
  score: number;
}

export interface ContentRecommendation {
  post: Post;
  author: User;
  relevanceScore: number;
  reason: string;
}
