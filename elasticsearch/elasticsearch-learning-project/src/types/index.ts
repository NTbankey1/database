export interface Article {
  id: string;
  title: string;
  content: string;
  author: string;
  tags: string[];
  category: string;
  publishedAt: Date;
  views: number;
  likes: number;
}

export interface SearchQuery {
  query?: string;
  tags?: string[];
  category?: string;
  author?: string;
  from?: number;
  size?: number;
}

export interface SearchResult {
  hits: {
    total: number;
    articles: Article[];
  };
  aggregations?: {
    categories?: { [key: string]: number };
    tags?: { [key: string]: number };
    authors?: { [key: string]: number };
  };
}

export interface SuggestResult {
  suggestions: string[];
}
