import { Router } from 'express';
import * as taskController from '../controllers/taskController';
import { authenticateToken } from '../middleware/auth';
import { upload } from '../config/multer';

const router = Router();

// 所有路由都需要认证
router.use(authenticateToken);

// 分发团队任务
router.post('/teams/:teamId/tasks/distribute', taskController.distributeTeamTasks);

// 获取团队任务
router.get('/teams/:teamId/tasks', taskController.getTeamTasks);

// 认领任务
router.post('/tasks/:taskId/claim', taskController.claimTask);

// 提交任务完成
router.post('/tasks/:taskId/submit', upload.single('file'), taskController.submitTaskCompletion);

// 整合任务
router.post('/teams/:teamId/tasks/consolidate', taskController.consolidateTasks);

// 获取任务状态
router.get('/teams/:teamId/tasks/status', taskController.getConsolidationStatus);

export default router;

