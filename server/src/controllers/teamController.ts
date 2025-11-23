import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import * as TeamModel from '../models/Team';
import * as UserModel from '../models/User';
import { pool } from '../config/database';

export const createTeam = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { team_name } = req.body;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    if (!team_name) {
      return res.status(400).json({ error: '团队名称是必需的' });
    }

    const team = await TeamModel.create(team_name, userId);

    res.status(201).json({
      team_id: team.team_id,
      team_name: team.team_name,
      invite_code: team.invite_code,
      created_by: team.created_by,
      created_at: team.created_at
    });
  } catch (error) {
    console.error('Create team error:', error);
    res.status(500).json({ error: '创建团队失败' });
  }
};

export const joinTeam = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { invite_code } = req.body;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    if (!invite_code) {
      return res.status(400).json({ error: '邀请码是必需的' });
    }

    // 查找团队
    const team = await TeamModel.findByInviteCode(invite_code);
    if (!team) {
      return res.status(404).json({ error: '无效的邀请码' });
    }

    // 检查用户是否已经是成员
    const members = await TeamModel.getTeamMembers(team.team_id);
    const isMember = members.some(m => m.user_id === userId);
    
    if (isMember) {
      return res.status(409).json({ error: '你已经是该团队的成员' });
    }

    // 添加成员
    await TeamModel.addMember(team.team_id, userId);

    res.status(200).json({
      message: '成功加入团队',
      team: {
        team_id: team.team_id,
        team_name: team.team_name,
        invite_code: team.invite_code
      }
    });
  } catch (error) {
    console.error('Join team error:', error);
    res.status(500).json({ error: '加入团队失败' });
  }
};

export const getTeamDetails = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { teamId } = req.params;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    const team = await TeamModel.findById(teamId);
    if (!team) {
      return res.status(404).json({ error: '团队不存在' });
    }

    // 检查用户是否是团队成员
    const members = await TeamModel.getTeamMembers(teamId);
    const isMember = members.some(m => m.user_id === userId);
    
    if (!isMember) {
      return res.status(403).json({ error: '无权访问此团队' });
    }

    res.json({
      team,
      members
    });
  } catch (error) {
    console.error('Get team details error:', error);
    res.status(500).json({ error: '获取团队详情失败' });
  }
};

export const getMyTeams = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    const query = `
      SELECT t.*
      FROM teams t
      JOIN team_members tm ON t.team_id = tm.team_id
      WHERE tm.user_id = $1 AND t.is_active = true
      ORDER BY t.created_at DESC
    `;

    const result = await pool.query(query, [userId]);

    res.json(result.rows);
  } catch (error) {
    console.error('Get my teams error:', error);
    res.status(500).json({ error: '获取团队列表失败' });
  }
};

export const leaveTeam = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { teamId } = req.params;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    const team = await TeamModel.findById(teamId);
    if (!team) {
      return res.status(404).json({ error: '团队不存在' });
    }

    // 检查是否是创建者
    if (team.created_by === userId) {
      return res.status(403).json({ error: '创建者不能离开团队，请删除团队' });
    }

    // 移除成员
    await TeamModel.removeMember(teamId, userId);

    res.json({ message: '已离开团队' });
  } catch (error) {
    console.error('Leave team error:', error);
    res.status(500).json({ error: '离开团队失败' });
  }
};

export const deleteTeam = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { teamId } = req.params;
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    const team = await TeamModel.findById(teamId);
    if (!team) {
      return res.status(404).json({ error: '团队不存在' });
    }

    // 验证是否是创建者
    if (team.created_by !== userId) {
      return res.status(403).json({ error: '只有创建者可以删除团队' });
    }

    // 删除团队
    await TeamModel.deleteTeam(teamId);

    res.json({ message: '团队已删除' });
  } catch (error) {
    console.error('Delete team error:', error);
    res.status(500).json({ error: '删除团队失败' });
  }
};

