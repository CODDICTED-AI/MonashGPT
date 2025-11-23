import { pool } from '../config/database';
import { generateUniqueInviteCode } from '../utils/inviteCode';

export interface Team {
  team_id: string;
  team_name: string;
  invite_code: string;
  created_by: string;
  created_at: Date;
  is_active: boolean;
}

export interface TeamMember {
  id: string;
  team_id: string;
  user_id: string;
  role: string;
  joined_at: Date;
}

// 创建团队
export const create = async (teamName: string, createdBy: string): Promise<Team> => {
  const inviteCode = await generateUniqueInviteCode();

  const query = `
    INSERT INTO teams (team_name, invite_code, created_by)
    VALUES ($1, $2, $3)
    RETURNING *
  `;

  const teamResult = await pool.query(query, [teamName, inviteCode, createdBy]);
  const team = teamResult.rows[0];

  // 将创建者添加为团队成员（owner角色）
  await addMember(team.team_id, createdBy, 'owner');

  return team;
};

// 根据ID查找团队
export const findById = async (teamId: string): Promise<Team | null> => {
  const query = 'SELECT * FROM teams WHERE team_id = $1 AND is_active = true';
  const result = await pool.query(query, [teamId]);
  return result.rows[0] || null;
};

// 根据邀请码查找团队
export const findByInviteCode = async (inviteCode: string): Promise<Team | null> => {
  const query = 'SELECT * FROM teams WHERE invite_code = $1 AND is_active = true';
  const result = await pool.query(query, [inviteCode]);
  return result.rows[0] || null;
};

// 获取团队成员
export const getTeamMembers = async (teamId: string): Promise<TeamMember[]> => {
  const query = `
    SELECT tm.*, u.username, u.email
    FROM team_members tm
    JOIN users u ON tm.user_id = u.user_id
    WHERE tm.team_id = $1
    ORDER BY tm.joined_at ASC
  `;
  const result = await pool.query(query, [teamId]);
  return result.rows;
};

// 添加成员
export const addMember = async (teamId: string, userId: string, role: string = 'member'): Promise<void> => {
  const query = `
    INSERT INTO team_members (team_id, user_id, role)
    VALUES ($1, $2, $3)
    ON CONFLICT (team_id, user_id) DO NOTHING
  `;
  await pool.query(query, [teamId, userId, role]);
};

// 移除成员
export const removeMember = async (teamId: string, userId: string): Promise<void> => {
  const query = 'DELETE FROM team_members WHERE team_id = $1 AND user_id = $2';
  await pool.query(query, [teamId, userId]);
};

// 删除团队
export const deleteTeam = async (teamId: string): Promise<void> => {
  const query = 'UPDATE teams SET is_active = false WHERE team_id = $1';
  await pool.query(query, [teamId]);
};

