import { Router } from 'express';
import { GraphController } from '../controllers/graphController';

const router = Router();
const controller = new GraphController();

// Users
router.post('/users', (req, res) => controller.createUser(req, res));
router.get('/users/:id', (req, res) => controller.getUser(req, res));
router.delete('/users/:id', (req, res) => controller.deleteUser(req, res));
router.get('/users/:userId/network', (req, res) => controller.getUserNetwork(req, res));

// Posts
router.post('/posts', (req, res) => controller.createPost(req, res));
router.get('/posts', (req, res) => controller.getPosts(req, res));

// Relationships
router.post('/follow', (req, res) => controller.followUser(req, res));
router.post('/like', (req, res) => controller.likePost(req, res));

// Recommendations
router.get('/recommendations/friends/:userId', (req, res) => controller.getFriendRecommendations(req, res));
router.get('/recommendations/content/:userId', (req, res) => controller.getContentRecommendations(req, res));

// Graph Operations
router.get('/path', (req, res) => controller.findShortestPath(req, res));

export default router;
