import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import * as DocumentModel from '../models/Document';
import * as TeamModel from '../models/Team';
import { uploadFileToS3, deleteFileFromS3 } from '../utils/fileUpload';
import { pool } from '../config/database';

export const uploadDocument = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    if (!req.file) {
      return res.status(400).json({ error: '请上传文件' });
    }

    const { teamId } = req.body;
    const file = req.file;
    const isTeamShared = !!teamId;

    // 如果指定了teamId，验证用户是团队成员
    if (teamId) {
      const team = await TeamModel.findById(teamId);
      if (!team) {
        return res.status(404).json({ error: '团队不存在' });
      }

      const members = await TeamModel.getTeamMembers(teamId);
      const isMember = members.some(m => m.user_id === userId);
      
      if (!isMember) {
        return res.status(403).json({ error: '您不是该团队的成员' });
      }
    }

    // 上传到S3
    const fileUrl = await uploadFileToS3(file.path, userId, teamId);

    // 创建文档记录
    const document = await DocumentModel.create({
      uploaded_by: userId,
      team_id: teamId || null,
      file_name: file.originalname,
      file_url: fileUrl,
      file_type: file.mimetype,
      file_size: file.size,
      is_team_shared: isTeamShared
    });

    res.status(201).json({
      document_id: document.document_id,
      file_name: document.file_name,
      file_url: document.file_url,
      file_type: document.file_type,
      file_size: document.file_size,
      is_team_shared: document.is_team_shared,
      uploaded_at: document.uploaded_at,
      message: '文档上传成功'
    });
  } catch (error) {
    console.error('Upload document error:', error);
    res.status(500).json({ error: '上传文档失败' });
  }
};

export const getUserDocuments = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    const { teamId } = req.query;
    
    const documents = await DocumentModel.getUserAccessibleDocuments(
      userId,
      teamId as string
    );

    res.json(documents);
  } catch (error) {
    console.error('Get user documents error:', error);
    res.status(500).json({ error: '获取文档列表失败' });
  }
};

export const getTeamDocuments = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { teamId } = req.params;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    // 验证用户是团队成员
    const team = await TeamModel.findById(teamId);
    if (!team) {
      return res.status(404).json({ error: '团队不存在' });
    }

    const members = await TeamModel.getTeamMembers(teamId);
    const isMember = members.some(m => m.user_id === userId);
    
    if (!isMember) {
      return res.status(403).json({ error: '无权访问此团队' });
    }

    const documents = await DocumentModel.findByTeam(teamId);
    res.json(documents);
  } catch (error) {
    console.error('Get team documents error:', error);
    res.status(500).json({ error: '获取团队文档失败' });
  }
};

export const deleteDocument = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { documentId } = req.params;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    // 查找文档
    const document = await DocumentModel.findById(documentId);
    if (!document) {
      return res.status(404).json({ error: '文档不存在' });
    }

    // 验证所有权或团队权限
    const isOwner = document.uploaded_by === userId;
    
    let hasTeamAccess = false;
    if (document.team_id && document.is_team_shared) {
      const members = await TeamModel.getTeamMembers(document.team_id);
      hasTeamAccess = members.some(m => m.user_id === userId);
    }

    if (!isOwner && !hasTeamAccess) {
      return res.status(403).json({ error: '无权删除此文档' });
    }

    // 从S3删除文件
    try {
      await deleteFileFromS3(document.file_url);
    } catch (error) {
      console.error('Delete from S3 error:', error);
      // 继续删除数据库记录
    }

    // 删除数据库记录
    await DocumentModel.deleteDocument(documentId);

    res.json({ message: '文档删除成功' });
  } catch (error) {
    console.error('Delete document error:', error);
    res.status(500).json({ error: '删除文档失败' });
  }
};

