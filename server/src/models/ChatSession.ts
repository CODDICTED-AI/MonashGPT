import { pool } from '../config/database';

export interface ChatSession {
  session_id: string;
  user_id: string;
  team_id: string | null;
  session_type: 'solo' | 'team';
  created_at: Date;
  last_activity: Date;
}

// 创建会话
export const create = async (userId: string, teamId: string | null, sessionType: 'solo' | 'team'): Promise<ChatSession> => {
  const query = `
    INSERT INTO chat_sessions (user_id, team_id, session_type)
    VALUES ($1, $2, $3)
    RETURNING *
  `;
  const result = await pool.query(query, [userId, teamId, sessionType]);
  return result.rows[0];
};

// 根据ID查找会话
export const findById = async (sessionId: string): Promise<ChatSession | null> => {
  const query = 'SELECT * FROM chat_sessions WHERE session_id = $1';
  const result = await pool.query(query, [sessionId]);
  return result.rows[0] || null;
};

// 查找用户的所有会话
export const findUserSessions = async (userId: string, sessionType?: 'solo' | 'team'): Promise<ChatSession[]> => {
  let query = 'SELECT * FROM chat_sessions WHERE user_id = $1';
  const params: any[] = [userId];

  if (sessionType) {
    query += ' AND session_type = $2';
    params.push(sessionType);
  }

  query += ' ORDER BY last_activity DESC';

  const result = await pool.query(query, params);
  return result.rows;
};

// 更新最后活动时间
export const updateLastActivity = async (sessionId: string): Promise<void> => {
  const query = 'UPDATE chat_sessions SET last_activity = CURRENT_TIMESTAMP WHERE session_id = $1';
  await pool.query(query, [sessionId]);
};

// 删除会话
export const deleteSession = async (sessionId: string): Promise<void> => {
  const query = 'DELETE FROM chat_sessions WHERE session_id = $1';
  await pool.query(query, [sessionId]);
};

