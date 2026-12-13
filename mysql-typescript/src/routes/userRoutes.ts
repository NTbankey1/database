import { Router } from 'express';
import { userController } from '../controllers/userController';

const router = Router();

// CRUD Operations
router.post('/', (req, res) => userController.createUser(req, res));
router.get('/', (req, res) => userController.getAllUsers(req, res));
router.get('/stats/total', (req, res) => userController.getTotalUsers(req, res));
router.get('/stats/post-count', (req, res) => userController.getUsersWithPostCount(req, res));
router.get('/stats/active-min-posts', (req, res) => userController.getActiveUsersWithMinPosts(req, res));
router.get('/:id', (req, res) => userController.getUserById(req, res));
router.get('/:id/posts', (req, res) => userController.getUserWithPosts(req, res));
router.put('/:id', (req, res) => userController.updateUser(req, res));
router.delete('/:id', (req, res) => userController.deleteUser(req, res));

export default router;

