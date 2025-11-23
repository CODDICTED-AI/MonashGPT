import { Router } from 'express';
import * as authController from '../controllers/authController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// 注册
router.post('/register', authController.register);

// 登录
router.post('/login', authController.login);

// 获取用户资料（需要认证）
router.get('/profile', authenticateToken, authController.getProfile);

export default router;

