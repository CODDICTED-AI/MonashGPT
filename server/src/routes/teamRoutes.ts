import { Router } from 'express';
import * as teamController from '../controllers/teamController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// 所有路由都需要认证
router.use(authenticateToken);

// 创建团队
router.post('/', teamController.createTeam);

// 加入团队
router.post('/join', teamController.joinTeam);

// 获取用户的所有团队
router.get('/', teamController.getMyTeams);

// 获取团队详情
router.get('/:teamId', teamController.getTeamDetails);

// 离开团队
router.delete('/:teamId/leave', teamController.leaveTeam);

// 删除团队
router.delete('/:teamId', teamController.deleteTeam);

export default router;

