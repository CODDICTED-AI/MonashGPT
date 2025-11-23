import { generateResponse } from './gptService';
import { taskConsolidationPrompt } from '../utils/promptTemplates';
import { pool } from '../config/database';
import { parseDocument } from './documentParser';
import { downloadFromS3 } from '../config/aws';
import * as TaskModel from '../models/Task';
import { DocumentModel } from '../models/Document';

export interface ConsolidationResult {
  consolidatedText: string;
  totalSubmissions: number;
}

// 整合任务提交
export const consolidateSubmissions = async (
  teamId: string
): Promise<ConsolidationResult> => {
  try {
    // 1. 获取所有任务提交
    const tasks = await TaskModel.findByTeam(teamId);
    
    const completedTasks = tasks.filter(t => t.status === 'completed');
    if (completedTasks.length === 0) {
      throw new Error('没有已完成的任务');
    }

    if (completedTasks.length !== tasks.length) {
      throw new Error('还有未完成的任务');
    }

    // 2. 获取所有提交内容
    const submissionQuery = `
      SELECT ts.*, t.task_content, t.task_order
      FROM task_submissions ts
      JOIN tasks t ON ts.task_id = t.task_id
      WHERE t.team_id = $1
      ORDER BY t.task_order ASC
    `;

    const submissionsResult = await pool.query(submissionQuery, [teamId]);
    const submissions = submissionsResult.rows;

    if (submissions.length === 0) {
      throw new Error('没有找到任务提交');
    }

    // 3. 解析所有提交文档
    const submissionContents: string[] = [];

    for (const submission of submissions) {
      try {
        // 从S3下载文件
        // 这里简化处理，实际需要解析URL并下载
        submissionContents.push(submission.submission_file_url);
      } catch (error) {
        console.error('Parse submission error:', error);
      }
    }

    // 4. 获取原始任务文档（如果有）
    let originalRequirements = '';
    // TODO: 从任务文档中提取原始要求

    // 5. 构建整合提示词
    const submissionsData = submissions.map((sub, index) => ({
      userId: sub.submitted_by,
      content: submissionContents[index] || sub.submission_file_url
    }));

    const prompt = taskConsolidationPrompt(originalRequirements, submissionsData);

    // 6. 调用GPT进行整合
    const messages = [
      {
        role: 'system' as const,
        content: '你是一个文档整合专家，能够将多个提交合并成一个完整、连贯的文档。'
      },
      {
        role: 'user' as const,
        content: prompt
      }
    ];

    const consolidatedText = await generateResponse(messages, 0.7);

    return {
      consolidatedText,
      totalSubmissions: submissions.length
    };
  } catch (error) {
    console.error('Consolidate submissions error:', error);
    throw error;
  }
};

