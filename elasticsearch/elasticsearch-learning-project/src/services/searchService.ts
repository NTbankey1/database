import { esClient } from '../config/elasticsearch';
import { Article, SearchQuery, SearchResult, SuggestResult } from '../types';

const INDEX_NAME = 'articles';

export class SearchService {
  /**
   * Index a new article
   */
  async indexArticle(article: Article): Promise<void> {
    await esClient.index({
      index: INDEX_NAME,
      id: article.id,
      document: article,
    });

    // Refresh index to make document immediately searchable
    await esClient.indices.refresh({ index: INDEX_NAME });
  }

  /**
   * Bulk index articles
   */
  async bulkIndexArticles(articles: Article[]): Promise<void> {
    const body = articles.flatMap((article) => [
      { index: { _index: INDEX_NAME, _id: article.id } },
      article,
    ]);

    await esClient.bulk({ body });
    await esClient.indices.refresh({ index: INDEX_NAME });
  }

  /**
   * Full-text search with faceted search and highlighting
   */
  async search(params: SearchQuery): Promise<SearchResult> {
    const { query, tags, category, author, from = 0, size = 10 } = params;

    const mustQueries: any[] = [];
    const filterQueries: any[] = [];

    // Full-text search on title and content
    if (query) {
      mustQueries.push({
        multi_match: {
          query,
          fields: ['title^3', 'content'], // Boost title by 3x
          type: 'best_fields',
          fuzziness: 'AUTO',
        },
      });
    }

    // Filter by tags
    if (tags && tags.length > 0) {
      filterQueries.push({
        terms: { tags },
      });
    }

    // Filter by category
    if (category) {
      filterQueries.push({
        term: { category },
      });
    }

    // Filter by author
    if (author) {
      filterQueries.push({
        match: { 'author.keyword': author },
      });
    }

    const searchBody: any = {
      from,
      size,
      query: {
        bool: {
          must: mustQueries.length > 0 ? mustQueries : [{ match_all: {} }],
          filter: filterQueries,
        },
      },
      highlight: {
        fields: {
          title: { number_of_fragments: 0 },
          content: { fragment_size: 150, number_of_fragments: 3 },
        },
        pre_tags: ['<mark>'],
        post_tags: ['</mark>'],
      },
      aggs: {
        categories: {
          terms: { field: 'category', size: 10 },
        },
        tags: {
          terms: { field: 'tags', size: 20 },
        },
        authors: {
          terms: { field: 'author.keyword', size: 10 },
        },
      },
      sort: [
        '_score',
        { publishedAt: { order: 'desc' } },
      ],
    };

    const response = await esClient.search({
      index: INDEX_NAME,
      body: searchBody,
    });

    const hits = response.hits.hits.map((hit: any) => ({
      ...hit._source,
      _score: hit._score,
      _highlights: hit.highlight,
    }));

    const aggregations: any = {};
    if (response.aggregations) {
      aggregations.categories = Object.fromEntries(
        (response.aggregations.categories as any).buckets.map((b: any) => [b.key, b.doc_count])
      );
      aggregations.tags = Object.fromEntries(
        (response.aggregations.tags as any).buckets.map((b: any) => [b.key, b.doc_count])
      );
      aggregations.authors = Object.fromEntries(
        (response.aggregations.authors as any).buckets.map((b: any) => [b.key, b.doc_count])
      );
    }

    return {
      hits: {
        total: typeof response.hits.total === 'number'
          ? response.hits.total
          : response.hits.total?.value || 0,
        articles: hits,
      },
      aggregations,
    };
  }

  /**
   * Autocomplete suggestions
   */
  async suggest(prefix: string): Promise<SuggestResult> {
    const response = await esClient.search({
      index: INDEX_NAME,
      body: {
        size: 5,
        query: {
          match: {
            title: {
              query: prefix,
              analyzer: 'autocomplete_search',
            },
          },
        },
        _source: ['title'],
      },
    });

    const suggestions = response.hits.hits.map((hit: any) => hit._source.title);

    return { suggestions };
  }

  /**
   * Get article by ID
   */
  async getById(id: string): Promise<Article | null> {
    try {
      const response = await esClient.get({
        index: INDEX_NAME,
        id,
      });

      return response._source as Article;
    } catch (error: any) {
      if (error.meta?.statusCode === 404) {
        return null;
      }
      throw error;
    }
  }

  /**
   * Update article
   */
  async updateArticle(id: string, updates: Partial<Article>): Promise<void> {
    await esClient.update({
      index: INDEX_NAME,
      id,
      doc: updates,
    });

    await esClient.indices.refresh({ index: INDEX_NAME });
  }

  /**
   * Delete article
   */
  async deleteArticle(id: string): Promise<void> {
    await esClient.delete({
      index: INDEX_NAME,
      id,
    });
  }

  /**
   * Get search analytics
   */
  async getAnalytics() {
    const response = await esClient.search({
      index: INDEX_NAME,
      body: {
        size: 0,
        aggs: {
          total_articles: {
            value_count: { field: 'id' },
          },
          total_views: {
            sum: { field: 'views' },
          },
          total_likes: {
            sum: { field: 'likes' },
          },
          avg_views: {
            avg: { field: 'views' },
          },
          top_categories: {
            terms: { field: 'category', size: 10 },
          },
          top_tags: {
            terms: { field: 'tags', size: 20 },
          },
          articles_by_month: {
            date_histogram: {
              field: 'publishedAt',
              calendar_interval: 'month',
            },
          },
        },
      },
    });

    return response.aggregations;
  }
}
