import { Router } from 'express';
import * as chatController from '../controllers/chatController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// 所有路由都需要认证
router.use(authenticateToken);

// 创建会话
router.post('/sessions', chatController.createSession);

// 获取用户的所有会话
router.get('/sessions', chatController.getUserSessions);

// 获取会话历史
router.get('/sessions/:sessionId/messages', chatController.getSessionHistory);

// 发送消息
router.post('/sessions/:sessionId/messages', chatController.sendMessage);

// 删除会话
router.delete('/sessions/:sessionId', chatController.deleteSession);

export default router;

