import { pool } from '../config/database';

export interface Message {
  message_id: string;
  session_id: string;
  user_id: string;
  message_type: 'user' | 'assistant';
  content: string;
  referenced_documents: string[];
  created_at: Date;
}

export interface CreateMessageData {
  session_id: string;
  user_id: string;
  message_type: 'user' | 'assistant';
  content: string;
  referenced_documents?: string[];
}

// 创建消息
export const create = async (messageData: CreateMessageData): Promise<Message> => {
  const query = `
    INSERT INTO messages (session_id, user_id, message_type, content, referenced_documents)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *
  `;
  
  const result = await pool.query(query, [
    messageData.session_id,
    messageData.user_id,
    messageData.message_type,
    messageData.content,
    messageData.referenced_documents || []
  ]);

  return result.rows[0];
};

// 获取会话的消息历史
export const getSessionMessages = async (sessionId: string, limit: number = 50, offset: number = 0): Promise<Message[]> => {
  const query = `
    SELECT * FROM messages
    WHERE session_id = $1
    ORDER BY created_at ASC
    LIMIT $2 OFFSET $3
  `;
  
  const result = await pool.query(query, [sessionId, limit, offset]);
  return result.rows;
};

// 删除会话的所有消息
export const deleteSessionMessages = async (sessionId: string): Promise<void> => {
  const query = 'DELETE FROM messages WHERE session_id = $1';
  await pool.query(query, [sessionId]);
};

