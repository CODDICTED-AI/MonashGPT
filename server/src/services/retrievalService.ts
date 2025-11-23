import { generateEmbedding } from './embeddingService';
import { searchSimilarChunks } from './vectorStore';
import * as DocumentModel from '../models/Document';

export interface RetrievedChunk {
  chunk_text: string;
  chunk_index: number;
  document_id: string;
  file_name?: string;
  similarity?: number;
}

// 检索相关文档块
export const retrieveRelevantChunks = async (
  query: string,
  userId: string,
  teamId?: string,
  topK: number = 5
): Promise<RetrievedChunk[]> => {
  try {
    // 1. 生成查询的嵌入向量
    const queryEmbedding = await generateEmbedding(query);

    // 2. 搜索相似块
    const chunks = await searchSimilarChunks(
      queryEmbedding,
      topK,
      {
        userId,
        teamId
      }
    );

    // 3. 返回相关信息
    return chunks.map(chunk => ({
      chunk_text: chunk.chunk_text,
      chunk_index: chunk.chunk_index,
      document_id: chunk.document_id,
      file_name: chunk.file_name || '未知文档',
      similarity: chunk.similarity
    }));
  } catch (error) {
    console.error('Retrieve relevant chunks error:', error);
    throw error;
  }
};

