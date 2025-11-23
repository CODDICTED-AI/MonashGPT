import { openai, CHAT_MODEL } from '../config/openai';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

// 生成GPT响应
export const generateResponse = async (
  messages: ChatMessage[],
  temperature: number = 0.7
): Promise<string> => {
  try {
    const response = await openai.chat.completions.create({
      model: CHAT_MODEL,
      messages: messages,
      temperature: temperature,
      max_tokens: 2000
    });

    return response.choices[0].message.content || '';
  } catch (error) {
    console.error('Generate response error:', error);
    throw new Error('生成回复失败');
  }
};

// 流式生成响应（可选）
export const generateStreamResponse = async (
  messages: ChatMessage[],
  onChunk: (chunk: string) => void,
  temperature: number = 0.7
): Promise<void> => {
  try {
    const stream = await openai.chat.completions.create({
      model: CHAT_MODEL,
      messages: messages,
      temperature: temperature,
      max_tokens: 2000,
      stream: true
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        onChunk(content);
      }
    }
  } catch (error) {
    console.error('Generate stream response error:', error);
    throw new Error('生成流式回复失败');
  }
};

