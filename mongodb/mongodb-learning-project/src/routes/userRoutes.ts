import { Router } from 'express';
import { userController } from '../controllers/userController.js';

const router = Router();

/**
 * User Routes
 * 
 * Định nghĩa tất cả routes liên quan đến User
 */

// POST /api/users - Tạo user mới
router.post('/', userController.createUser.bind(userController));

// GET /api/users - Lấy danh sách users
router.get('/', userController.getAllUsers.bind(userController));

// GET /api/users/search - Tìm kiếm users
router.get('/search', userController.searchUsers.bind(userController));

// GET /api/users/username/:username - Lấy user theo username
router.get('/username/:username', userController.getUserByUsername.bind(userController));

// GET /api/users/:id - Lấy user theo ID
router.get('/:id', userController.getUserById.bind(userController));

// PUT /api/users/:id - Cập nhật user
router.put('/:id', userController.updateUser.bind(userController));

// DELETE /api/users/:id - Xóa user
router.delete('/:id', userController.deleteUser.bind(userController));

export default router;

