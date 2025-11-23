// 提示词模板

export interface QuestionAnsweringContext {
  context: string;
  question: string;
}

export const questionAnsweringPrompt = (context: string, question: string): string => {
  return `你是一个智能助手，需要基于提供的文档内容回答用户的问题。

以下是相关文档内容：
${context}

用户问题：${question}

请根据文档内容提供详细、准确的答案。如果文档中没有相关信息，请明确说明。

回答：`;
};

export interface TaskDistributionContext {
  taskDocument: string;
  numMembers: number;
}

export const taskDistributionPrompt = (taskDocument: string, numMembers: number): string => {
  return `请将以下任务要求分析并平均分配给${numMembers}个团队成员。

任务要求：
${taskDocument}

请为每个成员创建一个清晰、独立的子任务，要求：
1. 每个子任务的难度和工作量应该尽可能相等
2. 子任务之间应该尽可能独立，减少依赖
3. 每个子任务应该包含具体的工作描述和交付物

请以JSON格式返回，格式如下：
[
  {
    "order": 1,
    "content": "任务1的详细描述...",
    "deliverable": "需要交付的内容..."
  },
  ...
]

只返回JSON数组，不要其他解释。`;
};

export interface TaskConsolidationContext {
  taskRequirements: string;
  submissions: Array<{ userId: string; content: string }>;
}

export const taskConsolidationPrompt = (taskRequirements: string, submissions: Array<{ userId: string; content: string }>): string => {
  let submissionText = submissions.map((sub, index) => 
    `成员${index + 1}的提交：\n${sub.content}\n`
  ).join('\n---\n\n');

  return `请将以下团队成员提交的任务合并为一个完整、连贯的文档。

原始任务要求：
${taskRequirements}

团队成员提交：
${submissionText}

请：
1. 整合所有提交的内容
2. 消除冗余和不一致之处
3. 保持内容的一致性和连贯性
4. 确保最终文档符合原始任务要求

返回整合后的完整文档内容。`;
};

export interface RubricGradingContext {
  rubric: string;
  submission: string;
}

export const rubricGradingPrompt = (rubric: string, submission: string): string => {
  return `请根据以下评分标准评估提交的内容。

评分标准：
${rubric}

提交内容：
${submission}

请为每个评分标准提供：
1. 分数（在最高分范围内）
2. 详细的评语（说明得分的理由和改进建议）

请以JSON格式返回，格式如下：
{
  "criteria": [
    {
      "name": "标准名称",
      "maxScore": 30,
      "score": 25,
      "feedback": "详细的评语..."
    }
  ],
  "totalScore": 95,
  "overallFeedback": "总体评价..."
}

只返回JSON，不要其他内容。`;
};

