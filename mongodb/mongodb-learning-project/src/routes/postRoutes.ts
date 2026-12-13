import { Router } from 'express';
import { postController } from '../controllers/postController.js';

const router: Router = Router();

/**
 * Post Routes
 */

// GET /api/posts/popular - Lấy posts phổ biến
router.get('/popular', postController.getPopularPosts.bind(postController));

// GET /api/posts/search - Tìm kiếm posts
router.get('/search', postController.searchPosts.bind(postController));

// GET /api/posts/author/:authorId - Lấy posts theo author
router.get('/author/:authorId', postController.getPostsByAuthor.bind(postController));

// POST /api/posts - Tạo post mới
router.post('/', postController.createPost.bind(postController));

// GET /api/posts - Lấy danh sách posts
router.get('/', postController.getAllPosts.bind(postController));

// GET /api/posts/:id - Lấy post theo ID
router.get('/:id', postController.getPostById.bind(postController));

// PUT /api/posts/:id - Cập nhật post
router.put('/:id', postController.updatePost.bind(postController));

// DELETE /api/posts/:id - Xóa post
router.delete('/:id', postController.deletePost.bind(postController));

export default router;

