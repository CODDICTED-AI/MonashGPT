import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

// 初始化OpenAI客户端
export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// 用于生成embeddings的模型
export const EMBEDDING_MODEL = 'text-embedding-3-small';
export const EMBEDDING_DIMENSIONS = 1536;

// 用于生成响应的模型
export const CHAT_MODEL = 'gpt-4-turbo-preview';

