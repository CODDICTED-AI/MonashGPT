import { Router } from 'express';
import * as assessmentController from '../controllers/assessmentController';
import { authenticateToken } from '../middleware/auth';
import { upload } from '../config/multer';

const router = Router();

// 所有路由都需要认证
router.use(authenticateToken);

// 上传评分标准
router.post('/rubrics/upload', upload.single('file'), assessmentController.uploadRubric);

// 评估文档
router.post('/assessments/evaluate', assessmentController.assessDocument);

// 获取评估记录
router.get('/assessments', assessmentController.getUserAssessments);

export default router;

