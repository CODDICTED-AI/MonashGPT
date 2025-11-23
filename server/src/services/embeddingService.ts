import { openai, EMBEDDING_MODEL } from '../config/openai';

export interface Embedding {
  vector: number[];
  dimensions: number;
}

// 生成单个文本的嵌入向量
export const generateEmbedding = async (text: string): Promise<number[]> => {
  try {
    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: text,
      dimensions: 1536
    });

    return response.data[0].embedding;
  } catch (error) {
    console.error('Generate embedding error:', error);
    throw new Error('生成嵌入向量失败');
  }
};

// 批量生成嵌入向量
export const batchGenerateEmbeddings = async (texts: string[]): Promise<number[][]> => {
  try {
    const embeddings: number[][] = [];

    // OpenAI API对批量请求有速率限制，所以逐个处理
    // 可以使用Promise.all并发处理以提高速度
    const batches = [];
    const batchSize = 10;

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      batches.push(
        Promise.all(
          batch.map(text => generateEmbedding(text))
        )
      );
    }

    const results = await Promise.all(batches);
    return results.flat();
  } catch (error) {
    console.error('Batch generate embeddings error:', error);
    throw new Error('批量生成嵌入向量失败');
  }
};

// 计算向量相似度（余弦相似度）
export const cosineSimilarity = (vecA: number[], vecB: number[]): number => {
  if (vecA.length !== vecB.length) {
    throw new Error('向量维度不匹配');
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
};

