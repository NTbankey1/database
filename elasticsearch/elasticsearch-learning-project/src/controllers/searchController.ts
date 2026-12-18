import { Request, Response } from 'express';
import { SearchService } from '../services/searchService';
import { Article } from '../types';

const searchService = new SearchService();

export class SearchController {
  /**
   * POST /api/articles - Index a new article
   */
  async indexArticle(req: Request, res: Response): Promise<void> {
    try {
      const article: Article = req.body;

      if (!article.id || !article.title || !article.content) {
        res.status(400).json({ error: 'Missing required fields: id, title, content' });
        return;
      }

      await searchService.indexArticle(article);
      res.status(201).json({ message: 'Article indexed successfully', id: article.id });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * POST /api/articles/bulk - Bulk index articles
   */
  async bulkIndex(req: Request, res: Response): Promise<void> {
    try {
      const articles: Article[] = req.body.articles;

      if (!Array.isArray(articles) || articles.length === 0) {
        res.status(400).json({ error: 'articles array is required' });
        return;
      }

      await searchService.bulkIndexArticles(articles);
      res.status(201).json({
        message: 'Articles indexed successfully',
        count: articles.length
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * GET /api/search - Search articles
   */
  async search(req: Request, res: Response): Promise<void> {
    try {
      const {
        q,
        tags,
        category,
        author,
        from = '0',
        size = '10',
      } = req.query;

      const searchParams = {
        query: q as string,
        tags: tags ? (tags as string).split(',') : undefined,
        category: category as string,
        author: author as string,
        from: parseInt(from as string, 10),
        size: parseInt(size as string, 10),
      };

      const results = await searchService.search(searchParams);
      res.json(results);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * GET /api/suggest - Autocomplete suggestions
   */
  async suggest(req: Request, res: Response): Promise<void> {
    try {
      const { q } = req.query;

      if (!q || typeof q !== 'string') {
        res.status(400).json({ error: 'Query parameter "q" is required' });
        return;
      }

      const results = await searchService.suggest(q);
      res.json(results);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * GET /api/articles/:id - Get article by ID
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const article = await searchService.getById(id);

      if (!article) {
        res.status(404).json({ error: 'Article not found' });
        return;
      }

      res.json(article);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * PUT /api/articles/:id - Update article
   */
  async updateArticle(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updates = req.body;

      await searchService.updateArticle(id, updates);
      res.json({ message: 'Article updated successfully', id });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * DELETE /api/articles/:id - Delete article
   */
  async deleteArticle(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      await searchService.deleteArticle(id);
      res.json({ message: 'Article deleted successfully', id });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * GET /api/analytics - Get search analytics
   */
  async getAnalytics(_req: Request, res: Response): Promise<void> {
    try {
      const analytics = await searchService.getAnalytics();
      res.json(analytics);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}
