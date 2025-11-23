// LangGraph工作流实现
// 注意：这是一个简化的实现，完整的LangGraph需要更多配置

import { generateResponse } from './gptService';
import { retrieveRelevantChunks } from './retrievalService';
import { questionAnsweringPrompt } from '../utils/promptTemplates';

export interface WorkflowState {
  query: string;
  userId: string;
  teamId?: string;
  retrievedChunks: any[];
  context: string;
  response: string;
  referencedDocuments: string[];
}

// 简化的RAG工作流
export const executeRAGWorkflow = async (
  query: string,
  userId: string,
  teamId?: string
): Promise<{ response: string; referencedDocuments: string[] }> => {
  try {
    // 1. 检索相关文档块
    const chunks = await retrieveRelevantChunks(query, userId, teamId, 5);

    // 2. 构建上下文
    const context = chunks
      .map((chunk, index) => `[${index + 1}] ${chunk.chunk_text}`)
      .join('\n\n');

    // 3. 构建提示词
    const prompt = questionAnsweringPrompt(context, query);

    // 4. 生成回复
    const messages = [
      {
        role: 'system' as const,
        content: '你是一个专业的文档问答助手，基于提供的文档内容回答问题。'
      },
      {
        role: 'user' as const,
        content: prompt
      }
    ];

    const response = await generateResponse(messages, 0.7);

    // 5. 提取引用的文档
    const referencedDocuments = [...new Set(chunks.map(c => c.document_id))];

    return {
      response,
      referencedDocuments
    };
  } catch (error) {
    console.error('Execute RAG workflow error:', error);
    throw error;
  }
};

