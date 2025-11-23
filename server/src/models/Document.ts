import { pool } from '../config/database';

export interface Document {
  document_id: string;
  uploaded_by: string;
  team_id: string | null;
  file_name: string;
  file_url: string;
  file_type: string;
  file_size: number;
  is_team_shared: boolean;
  uploaded_at: Date;
  metadata: any;
}

export interface CreateDocumentData {
  uploaded_by: string;
  team_id?: string | null;
  file_name: string;
  file_url: string;
  file_type: string;
  file_size: number;
  is_team_shared: boolean;
  metadata?: any;
}

// 创建文档记录
export const create = async (documentData: CreateDocumentData): Promise<Document> => {
  const query = `
    INSERT INTO documents (uploaded_by, team_id, file_name, file_url, file_type, file_size, is_team_shared, metadata)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *
  `;

  const result = await pool.query(query, [
    documentData.uploaded_by,
    documentData.team_id || null,
    documentData.file_name,
    documentData.file_url,
    documentData.file_type,
    documentData.file_size,
    documentData.is_team_shared,
    JSON.stringify(documentData.metadata || {})
  ]);

  return result.rows[0];
};

// 根据ID查找文档
export const findById = async (documentId: string): Promise<Document | null> => {
  const query = 'SELECT * FROM documents WHERE document_id = $1';
  const result = await pool.query(query, [documentId]);
  return result.rows[0] || null;
};

// 查找用户的所有文档
export const findByUser = async (userId: string): Promise<Document[]> => {
  const query = 'SELECT * FROM documents WHERE uploaded_by = $1 ORDER BY uploaded_at DESC';
  const result = await pool.query(query, [userId]);
  return result.rows;
};

// 查找团队的所有文档
export const findByTeam = async (teamId: string): Promise<Document[]> => {
  const query = 'SELECT * FROM documents WHERE team_id = $1 AND is_team_shared = true ORDER BY uploaded_at DESC';
  const result = await pool.query(query, [teamId]);
  return result.rows;
};

// 获取用户可访问的文档（包括个人和团队的）
export const getUserAccessibleDocuments = async (userId: string, teamId?: string): Promise<Document[]> => {
  let query = `
    SELECT * FROM documents
    WHERE uploaded_by = $1
  `;
  
  const params: any[] = [userId];

  if (teamId) {
    query += ` OR (team_id = $2 AND is_team_shared = true)`;
    params.push(teamId);
  }

  query += ` ORDER BY uploaded_at DESC`;

  const result = await pool.query(query, params);
  return result.rows;
};

// 删除文档
export const deleteDocument = async (documentId: string): Promise<void> => {
  const query = 'DELETE FROM documents WHERE document_id = $1';
  await pool.query(query, [documentId]);
};

// 导出模型函数对象
export const DocumentModel = {
  create,
  findById,
  findByUser,
  findByTeam,
  getUserAccessibleDocuments,
  deleteDocument
};

