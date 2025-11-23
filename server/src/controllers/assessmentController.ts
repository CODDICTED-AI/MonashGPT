import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import * as RubricModel from '../models/Rubric';
import { uploadFileToS3 } from '../utils/fileUpload';
import { parseRubric } from '../services/rubricParser';
import { assessSubmission } from '../services/assessmentService';

// 上传评分标准
export const uploadRubric = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { teamId } = req.body;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    if (!req.file) {
      return res.status(400).json({ error: '请上传评分标准文件' });
    }

    // 上传文件到S3
    const fileUrl = await uploadFileToS3(req.file.path, userId, teamId);

    // 解析评分标准
    // TODO: 从S3下载并解析文件
    const rubricContent = req.file.originalname; // 简化处理

    const parsedRubric = await parseRubric(rubricContent);

    // 创建评分标准记录
    const rubric = await RubricModel.create({
      team_id: teamId || null,
      uploaded_by: userId,
      rubric_content: rubricContent,
      criteria: parsedRubric.criteria
    });

    res.status(201).json({
      rubric_id: rubric.rubric_id,
      criteria: parsedRubric.criteria,
      totalScore: parsedRubric.totalScore
    });
  } catch (error) {
    console.error('Upload rubric error:', error);
    res.status(500).json({ error: '上传评分标准失败' });
  }
};

// 评估文档
export const assessDocument = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { rubricId, submissionId } = req.body;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    if (!rubricId || !submissionId) {
      return res.status(400).json({ error: '请提供评分标准ID和提交ID' });
    }

    // 执行评估
    const assessment = await assessSubmission(rubricId, submissionId);

    res.json({
      message: '评估完成',
      assessment
    });
  } catch (error) {
    console.error('Assess document error:', error);
    res.status(500).json({ error: '评估失败' });
  }
};

// 获取用户的评估记录
export const getUserAssessments = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    const query = `
      SELECT a.*, r.rubric_content, d.file_name
      FROM assessments a
      LEFT JOIN rubrics r ON a.rubric_id = r.rubric_id
      LEFT JOIN documents d ON a.document_id = d.document_id
      WHERE a.predicted_score IS NOT NULL
      ORDER BY a.assessed_at DESC
      LIMIT 50
    `;

    const result = await pool.query(query);
    
    res.json(result.rows.map(row => ({
      assessment_id: row.assessment_id,
      rubric: row.rubric_content,
      document: row.file_name,
      score: JSON.parse(row.predicted_score),
      assessed_at: row.assessed_at
    })));
  } catch (error) {
    console.error('Get user assessments error:', error);
    res.status(500).json({ error: '获取评估记录失败' });
  }
};

import { pool } from '../config/database';

