import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import * as TaskModel from '../models/Task';
import * as TeamModel from '../models/Team';
import { distributeTasks as distributeTasksService } from '../services/taskDistributionService';
import { consolidateSubmissions } from '../services/taskConsolidationService';
import { getIO } from '../config/socket';
import { uploadFileToS3 } from '../utils/fileUpload';
import { pool } from '../config/database';
import fs from 'fs';
import path from 'path';

// 分发团队任务
export const distributeTeamTasks = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { teamId } = req.params;
    const { taskDocumentId } = req.body;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    if (!taskDocumentId) {
      return res.status(400).json({ error: '请提供任务文档ID' });
    }

    // 验证用户是团队成员
    const team = await TeamModel.findById(teamId);
    if (!team) {
      return res.status(404).json({ error: '团队不存在' });
    }

    const members = await TeamModel.getTeamMembers(teamId);
    const isMember = members.some(m => m.user_id === userId);
    
    if (!isMember) {
      return res.status(403).json({ error: '您不是该团队的成员' });
    }

    // 分发任务
    const tasks = await distributeTasksService(taskDocumentId, teamId);

    // 通过Socket.io广播任务分发
    const io = getIO();
    io.to(`team:${teamId}`).emit('tasks_distributed', {
      teamId,
      tasks
    });

    res.status(201).json({
      message: '任务分发成功',
      tasks
    });
  } catch (error) {
    console.error('Distribute team tasks error:', error);
    res.status(500).json({ error: '分发任务失败' });
  }
};

// 获取团队任务
export const getTeamTasks = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { teamId } = req.params;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    // 验证团队权限
    const team = await TeamModel.findById(teamId);
    if (!team) {
      return res.status(404).json({ error: '团队不存在' });
    }

    const members = await TeamModel.getTeamMembers(teamId);
    const isMember = members.some(m => m.user_id === userId);
    
    if (!isMember) {
      return res.status(403).json({ error: '无权访问此团队' });
    }

    const tasks = await TaskModel.findByTeam(teamId);

    res.json(tasks);
  } catch (error) {
    console.error('Get team tasks error:', error);
    res.status(500).json({ error: '获取任务列表失败' });
  }
};

// 认领任务
export const claimTask = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { taskId } = req.params;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    // 认领任务
    const task = await TaskModel.claimTask(taskId, userId);

    // 获取团队ID并广播
    const teamId = task.team_id;
    const io = getIO();
    io.to(`team:${teamId}`).emit('task_claimed', {
      taskId,
      assignedTo: userId
    });

    res.json({
      message: '任务认领成功',
      task
    });
  } catch (error) {
    console.error('Claim task error:', error);
    if (error instanceof Error && error.message === '任务已被认领') {
      res.status(409).json({ error: error.message });
    } else {
      res.status(500).json({ error: '认领任务失败' });
    }
  }
};

// 提交任务完成
export const submitTaskCompletion = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { taskId } = req.params;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    if (!req.file) {
      return res.status(400).json({ error: '请上传任务提交文件' });
    }

    // 上传文件到S3
    const fileUrl = await uploadFileToS3(req.file.path, userId);

    // 提交任务
    await TaskModel.submitTask(taskId, fileUrl);

    // 获取任务信息
    const tasks = await pool.query('SELECT * FROM tasks WHERE task_id = $1', [taskId]);
    const task = tasks.rows[0];

    // 广播任务完成
    const io = getIO();
    io.to(`team:${task.team_id}`).emit('task_completed', {
      taskId,
      submittedBy: userId
    });

    res.json({
      message: '任务提交成功',
      taskId
    });
  } catch (error) {
    console.error('Submit task completion error:', error);
    res.status(500).json({ error: '提交任务失败' });
  }
};

// 整合任务
export const consolidateTasks = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { teamId } = req.params;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    // 验证用户是团队成员
    const team = await TeamModel.findById(teamId);
    if (!team) {
      return res.status(404).json({ error: '团队不存在' });
    }

    const members = await TeamModel.getTeamMembers(teamId);
    const isMember = members.some(m => m.user_id === userId);
    
    if (!isMember) {
      return res.status(403).json({ error: '您不是该团队的成员' });
    }

    // 检查所有任务是否已完成
    const tasks = await TaskModel.findByTeam(teamId);
    const completedTasks = tasks.filter(t => t.status === 'completed');
    
    if (tasks.length === 0) {
      return res.status(400).json({ error: '团队没有任务' });
    }

    if (completedTasks.length !== tasks.length) {
      return res.status(400).json({ 
        error: '还有任务未完成',
        completed: completedTasks.length,
        total: tasks.length
      });
    }

    // 执行整合
    const result = await consolidateSubmissions(teamId);

    // 创建整合后的文档
    // TODO: 将整合结果保存为新文档

    const io = getIO();
    io.to(`team:${teamId}`).emit('tasks_consolidated', {
      teamId,
      consolidatedText: result.consolidatedText
    });

    res.json({
      message: '任务整合成功',
      consolidatedText: result.consolidatedText,
      totalSubmissions: result.totalSubmissions
    });
  } catch (error) {
    console.error('Consolidate tasks error:', error);
    res.status(500).json({ error: '整合任务失败' });
  }
};

// 获取任务状态
export const getConsolidationStatus = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { teamId } = req.params;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    // 验证团队权限
    const team = await TeamModel.findById(teamId);
    if (!team) {
      return res.status(404).json({ error: '团队不存在' });
    }

    const members = await TeamModel.getTeamMembers(teamId);
    const isMember = members.some(m => m.user_id === userId);
    
    if (!isMember) {
      return res.status(403).json({ error: '无权访问此团队' });
    }

    const tasks = await TaskModel.findByTeam(teamId);
    const completedTasks = tasks.filter(t => t.status === 'completed');

    res.json({
      total: tasks.length,
      completed: completedTasks.length,
      progress: tasks.length > 0 ? (completedTasks.length / tasks.length) * 100 : 0,
      allCompleted: completedTasks.length === tasks.length && tasks.length > 0
    });
  } catch (error) {
    console.error('Get consolidation status error:', error);
    res.status(500).json({ error: '获取任务状态失败' });
  }
};
