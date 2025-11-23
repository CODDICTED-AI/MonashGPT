import { Router } from 'express';
import * as documentController from '../controllers/documentController';
import { authenticateToken } from '../middleware/auth';
import { upload } from '../config/multer';

const router = Router();

// 所有路由都需要认证
router.use(authenticateToken);

// 上传文档
router.post('/upload', upload.single('file'), documentController.uploadDocument);

// 获取用户的所有文档
router.get('/', documentController.getUserDocuments);

// 获取团队的文档
router.get('/team/:teamId', documentController.getTeamDocuments);

// 删除文档
router.delete('/:documentId', documentController.deleteDocument);

export default router;

