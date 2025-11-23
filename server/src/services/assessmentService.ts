import { generateResponse } from './gptService';
import { rubricGradingPrompt } from '../utils/promptTemplates';
import * as RubricModel from '../models/Rubric';
import { pool } from '../config/database';
import { parseRubric } from './rubricParser';

export interface AssessmentResult {
  assessment_id: string;
  criteria: Array<{
    name: string;
    maxScore: number;
    score: number;
    feedback: string;
  }>;
  totalScore: number;
  overallFeedback: string;
}

// 评估提交内容
export const assessSubmission = async (
  rubricId: string,
  submissionId: string
): Promise<AssessmentResult> => {
  try {
    // 1. 获取评分标准
    const rubric = await RubricModel.findById(rubricId);
    if (!rubric) {
      throw new Error('评分标准不存在');
    }

    const criteria = typeof rubric.criteria === 'string' 
      ? JSON.parse(rubric.criteria) 
      : rubric.criteria;

    // 2. 获取提交内容
    const submissionQuery = `
      SELECT ts.*, d.file_name, d.file_url
      FROM task_submissions ts
      LEFT JOIN documents d ON ts.submission_file_url = d.file_url
      WHERE ts.submission_id = $1
    `;

    const submissionResult = await pool.query(submissionQuery, [submissionId]);
    const submission = submissionResult.rows[0];

    if (!submission) {
      throw new Error('提交不存在');
    }

    // 3. 获取实际提交内容（简化处理）
    const submissionContent = submission.submission_file_url; // 简化，实际需要解析文档

    // 4. 构建评估提示词
    const prompt = rubricGradingPrompt(rubric.rubric_content, submissionContent);

    // 5. 调用GPT进行评估
    const messages = [
      {
        role: 'system' as const,
        content: '你是一个专业的评估专家，能够根据评分标准准确评估提交内容。'
      },
      {
        role: 'user' as const,
        content: prompt
      }
    ];

    const response = await generateResponse(messages, 0.3);

    // 6. 解析评估结果
    const assessmentData: any = JSON.parse(response);

    // 7. 存储评估结果
    const insertQuery = `
      INSERT INTO assessments (rubric_id, submission_id, predicted_score, feedback)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;

    const assessmentResult = await pool.query(insertQuery, [
      rubricId,
      submissionId,
      JSON.stringify(assessmentData),
      assessmentData.overallFeedback || ''
    ]);

    return {
      assessment_id: assessmentResult.rows[0].assessment_id,
      criteria: assessmentData.criteria || [],
      totalScore: assessmentData.totalScore || 0,
      overallFeedback: assessmentData.overallFeedback || ''
    };
  } catch (error) {
    console.error('Assess submission error:', error);
    throw error;
  }
};

