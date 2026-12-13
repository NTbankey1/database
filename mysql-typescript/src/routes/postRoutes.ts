import { Router } from 'express';
import { postController } from '../controllers/postController';

const router = Router();

// CRUD Operations
router.post('/', (req, res) => postController.createPost(req, res));
router.get('/', (req, res) => postController.getAllPosts(req, res));
router.get('/with-authors', (req, res) => postController.getAllPostsWithAuthors(req, res));
router.get('/published', (req, res) => postController.getPublishedPosts(req, res));
router.get('/stats/overview', (req, res) => postController.getPostStats(req, res));
router.get('/stats/by-author', (req, res) => postController.getPostCountByAuthor(req, res));
router.get('/stats/author-stats', (req, res) => postController.getAuthorStats(req, res));
router.get('/author/:authorId', (req, res) => postController.getPostsByAuthor(req, res));
router.get('/:id', (req, res) => postController.getPostById(req, res));
router.get('/:id/with-author', (req, res) => postController.getPostWithAuthor(req, res));
router.put('/:id', (req, res) => postController.updatePost(req, res));
router.post('/:id/view', (req, res) => postController.incrementViewCount(req, res));
router.post('/:id/like', (req, res) => postController.incrementLikeCount(req, res));
router.delete('/:id', (req, res) => postController.deletePost(req, res));

// Transaction Examples
router.post('/transaction/create', (req, res) => postController.createPostWithTransaction(req, res));
router.post('/transaction/transfer', (req, res) => postController.transferPosts(req, res));

export default router;

