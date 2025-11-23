import { pool } from '../config/database';
import { pool as pgPool } from '../config/database';

export interface DocumentEmbedding {
  embedding_id: string;
  document_id: string;
  chunk_index: number;
  chunk_text: string;
  embedding_vector: number[] | string;
  metadata: Record<string, any>;
  file_name?: string;
  uploaded_by?: string;
  is_team_shared?: boolean;
  similarity?: number;
}

// 存储文档嵌入
export const storeEmbedding = async (
  documentId: string,
  chunkIndex: number,
  chunkText: string,
  embeddingVector: number[]
): Promise<void> => {
  const query = `
    INSERT INTO document_embeddings (document_id, chunk_index, chunk_text, embedding_vector, metadata)
    VALUES ($1, $2, $3, $4::text, $5::jsonb)
  `;

  try {
    // 将向量转换为JSON字符串存储
    const vectorStr = JSON.stringify(embeddingVector);
    
    await pgPool.query(query, [
      documentId,
      chunkIndex,
      chunkText,
      vectorStr,
      JSON.stringify({})
    ]);
  } catch (error) {
    console.error('Store embedding error:', error);
    throw error;
  }
};

// 批量存储嵌入
export const batchStoreEmbeddings = async (
  documentId: string,
  chunks: Array<{ text: string; embedding: number[] }>
): Promise<void> => {
  try {
    for (let i = 0; i < chunks.length; i++) {
      await storeEmbedding(documentId, i, chunks[i].text, chunks[i].embedding);
    }
  } catch (error) {
    console.error('Batch store embeddings error:', error);
    throw error;
  }
};

// 搜索相似文档块
export const searchSimilarChunks = async (
  queryEmbedding: number[],
  limit: number = 5,
  filters?: {
    userId?: string;
    teamId?: string;
    documentIds?: string[];
  }
): Promise<DocumentEmbedding[]> => {
  try {
    // 构建过滤条件
    let whereClause = 'WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    // 计算与查询向量的相似度
    const queryVectorStr = JSON.stringify(queryEmbedding);

    // 基础查询
    let query = `
      SELECT 
        e.*,
        d.document_id,
        d.file_name,
        d.uploaded_by,
        d.is_team_shared
      FROM document_embeddings e
      JOIN documents d ON e.document_id = d.document_id
      ${whereClause}
    `;

    // 添加权限过滤
    if (filters?.userId) {
      query += ` AND (d.uploaded_by = $${paramIndex} OR d.is_team_shared = true)`;
      params.push(filters.userId);
      paramIndex++;
    }

    if (filters?.teamId) {
      query += ` AND d.team_id = $${paramIndex}`;
      params.push(filters.teamId);
      paramIndex++;
    }

    if (filters?.documentIds && filters.documentIds.length > 0) {
      query += ` AND e.document_id = ANY($${paramIndex})`;
      params.push(filters.documentIds);
      paramIndex++;
    }

    query += ` ORDER BY e.embedding_id LIMIT $${paramIndex}`;
    params.push(limit);

    const result = await pgPool.query(query, params);

    // 解析返回的嵌入向量
    return result.rows.map((row: any) => ({
      embedding_id: row.embedding_id,
      document_id: row.document_id,
      chunk_index: row.chunk_index,
      chunk_text: row.chunk_text,
      embedding_vector: typeof row.embedding_vector === 'string' 
        ? JSON.parse(row.embedding_vector) 
        : row.embedding_vector,
      metadata: row.metadata,
      file_name: row.file_name,
      uploaded_by: row.uploaded_by,
      is_team_shared: row.is_team_shared
    }));
  } catch (error) {
    console.error('Search similar chunks error:', error);
    throw error;
  }
};

// 计算余弦相似度
const cosineSimilarity = (vecA: number[], vecB: number[]): number => {
  if (vecA.length !== vecB.length) return 0;

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  return denominator === 0 ? 0 : dotProduct / denominator;
};

// 使用余弦相似度排序结果
export const rankBySimilarity = (
  queryEmbedding: number[],
  chunks: DocumentEmbedding[]
): DocumentEmbedding[] => {
  return chunks.map(chunk => ({
    ...chunk,
    similarity: typeof chunk.embedding_vector === 'string'
      ? cosineSimilarity(queryEmbedding, JSON.parse(chunk.embedding_vector))
      : cosineSimilarity(queryEmbedding, chunk.embedding_vector as number[])
  })).sort((a: any, b: any) => b.similarity - a.similarity);
};

// 删除文档的所有嵌入
export const deleteDocumentEmbeddings = async (documentId: string): Promise<void> => {
  const query = 'DELETE FROM document_embeddings WHERE document_id = $1';
  await pgPool.query(query, [documentId]);
};

