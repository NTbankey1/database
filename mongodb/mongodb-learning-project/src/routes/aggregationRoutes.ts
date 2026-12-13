import { Router } from 'express';
import { aggregationController } from '../controllers/aggregationController.js';

const router: Router = Router();

/**
 * Aggregation Routes
 * 
 * Các routes sử dụng aggregation pipelines
 */

// GET /api/analytics/posts-by-author
router.get(
  '/posts-by-author',
  aggregationController.getPostCountByAuthor.bind(aggregationController)
);

// GET /api/analytics/posts-with-authors
router.get(
  '/posts-with-authors',
  aggregationController.getPostsWithAuthorDetails.bind(aggregationController)
);

// GET /api/analytics/post-statistics
router.get(
  '/post-statistics',
  aggregationController.getPostStatistics.bind(aggregationController)
);

// GET /api/analytics/post-analytics
router.get(
  '/post-analytics',
  aggregationController.getPostAnalytics.bind(aggregationController)
);

// GET /api/analytics/posts-by-popularity
router.get(
  '/posts-by-popularity',
  aggregationController.getPostsByPopularity.bind(aggregationController)
);

// GET /api/analytics/posts-by-time-range
router.get(
  '/posts-by-time-range',
  aggregationController.getPostsByTimeRange.bind(aggregationController)
);

export default router;

