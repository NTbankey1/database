import { Router } from 'express';
import { transactionService } from '../services/transactionService.js';

const router: Router = Router();

/**
 * Transaction Routes
 * 
 * Các routes demo về transactions trong MongoDB
 */

// POST /api/transactions/user-with-post
// Tạo user và post đầu tiên trong một transaction
router.post('/user-with-post', async (req, res) => {
  try {
    const { userData, postData } = req.body;

    if (!userData || !postData) {
      return res.status(400).json({
        success: false,
        message: 'userData và postData là bắt buộc',
      });
    }

    const result = await transactionService.createUserWithFirstPost(
      userData,
      postData
    );

    res.status(201).json({
      success: true,
      message: 'User và post đã được tạo trong transaction',
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Lỗi khi tạo transaction',
    });
  }
});

// DELETE /api/transactions/user-and-posts/:userId
// Xóa user và tất cả posts trong một transaction
router.delete('/user-and-posts/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await transactionService.deleteUserAndPosts(userId);

    res.status(200).json({
      success: true,
      message: 'User và posts đã được xóa trong transaction',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Lỗi khi xóa transaction',
    });
  }
});

// POST /api/transactions/transfer-likes
// Transfer likes từ post này sang post khác
router.post('/transfer-likes', async (req, res) => {
  try {
    const { fromPostId, toPostId } = req.body;

    if (!fromPostId || !toPostId) {
      return res.status(400).json({
        success: false,
        message: 'fromPostId và toPostId là bắt buộc',
      });
    }

    const result = await transactionService.transferLikes(fromPostId, toPostId);

    res.status(200).json({
      success: true,
      message: 'Likes đã được transfer trong transaction',
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Lỗi khi transfer likes',
    });
  }
});

export default router;

