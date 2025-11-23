import { generateResponse } from './gptService';

export interface Criterion {
  name: string;
  maxScore: number;
  description: string;
  levels: Array<{
    level: string;
    score: number;
    description: string;
  }>;
}

export interface ParsedRubric {
  criteria: Criterion[];
  totalScore: number;
}

// 解析评分标准
export const parseRubric = async (rubricContent: string): Promise<ParsedRubric> => {
  try {
    const prompt = `
请解析以下评分标准，提取出所有评分维度和具体标准。

评分标准：
${rubricContent}

请以JSON格式返回，格式如下：
{
  "criteria": [
    {
      "name": "评分维度名称",
      "maxScore": 30,
      "description": "维度描述",
      "levels": [
        {
          "level": "优秀",
          "score": 30,
          "description": "标准描述"
        },
        {
          "level": "良好",
          "score": 20,
          "description": "标准描述"
        }
      ]
    }
  ],
  "totalScore": 100
}

只返回JSON，不要其他解释。
`;

    const messages = [
      {
        role: 'system' as const,
        content: '你是一个评分标准解析专家，能够准确提取评分维度和标准。'
      },
      {
        role: 'user' as const,
        content: prompt
      }
    ];

    const response = await generateResponse(messages, 0.3);

    // 解析JSON响应
    const parsedRubric: ParsedRubric = JSON.parse(response);

    return parsedRubric;
  } catch (error) {
    console.error('Parse rubric error:', error);
    // 如果解析失败，返回默认结构
    return {
      criteria: [
        {
          name: '总体质量',
          maxScore: 100,
          description: '文档的总体质量',
          levels: [
            { level: '优秀', score: 90, description: '高质量' },
            { level: '良好', score: 70, description: '质量较好' },
            { level: '及格', score: 50, description: '质量一般' }
          ]
        }
      ],
      totalScore: 100
    };
  }
};

