import { Router } from 'express';
import { SearchController } from '../controllers/searchController';

const router = Router();
const searchController = new SearchController();

// Article CRUD
router.post('/articles', (req, res) => searchController.indexArticle(req, res));
router.post('/articles/bulk', (req, res) => searchController.bulkIndex(req, res));
router.get('/articles/:id', (req, res) => searchController.getById(req, res));
router.put('/articles/:id', (req, res) => searchController.updateArticle(req, res));
router.delete('/articles/:id', (req, res) => searchController.deleteArticle(req, res));

// Search
router.get('/search', (req, res) => searchController.search(req, res));
router.get('/suggest', (req, res) => searchController.suggest(req, res));

// Analytics
router.get('/analytics', (req, res) => searchController.getAnalytics(req, res));

export default router;
