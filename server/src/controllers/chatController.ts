import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import * as ChatSessionModel from '../models/ChatSession';
import * as MessageModel from '../models/Message';
import { executeRAGWorkflow } from '../services/langgraphService';
import { getIO } from '../config/socket';

// 创建聊天会话
export const createSession = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { teamId, sessionType } = req.body;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    if (!sessionType || !['solo', 'team'].includes(sessionType)) {
      return res.status(400).json({ error: '会话类型必须是solo或team' });
    }

    // 如果是team会话，需要验证teamId
    if (sessionType === 'team' && !teamId) {
      return res.status(400).json({ error: '团队会话需要teamId' });
    }

    const session = await ChatSessionModel.create(userId, teamId, sessionType);

    res.status(201).json(session);
  } catch (error) {
    console.error('Create session error:', error);
    res.status(500).json({ error: '创建会话失败' });
  }
};

// 获取用户的所有会话
export const getUserSessions = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { sessionType } = req.query;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    const sessions = await ChatSessionModel.findUserSessions(
      userId,
      sessionType as 'solo' | 'team'
    );

    res.json(sessions);
  } catch (error) {
    console.error('Get user sessions error:', error);
    res.status(500).json({ error: '获取会话列表失败' });
  }
};

// 获取会话历史
export const getSessionHistory = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { sessionId } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    // 验证会话访问权限
    const session = await ChatSessionModel.findById(sessionId);
    if (!session) {
      return res.status(404).json({ error: '会话不存在' });
    }

    if (session.user_id !== userId) {
      return res.status(403).json({ error: '无权访问此会话' });
    }

    const messages = await MessageModel.getSessionMessages(
      sessionId,
      Number(limit),
      Number(offset)
    );

    res.json(messages);
  } catch (error) {
    console.error('Get session history error:', error);
    res.status(500).json({ error: '获取会话历史失败' });
  }
};

// 发送消息
export const sendMessage = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { sessionId } = req.params;
    const { content } = req.body;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    if (!content) {
      return res.status(400).json({ error: '消息内容不能为空' });
    }

    // 验证会话访问权限
    const session = await ChatSessionModel.findById(sessionId);
    if (!session) {
      return res.status(404).json({ error: '会话不存在' });
    }

    if (session.user_id !== userId && !session.team_id) {
      return res.status(403).json({ error: '无权访问此会话' });
    }

    // 1. 存储用户消息
    const userMessage = await MessageModel.create({
      session_id: sessionId,
      user_id: userId,
      message_type: 'user',
      content: content
    });

    // 2. 执行RAG工作流生成回复
    const { response: assistantResponse, referencedDocuments } = await executeRAGWorkflow(
      content,
      userId,
      session.team_id || undefined
    );

    // 3. 存储助手回复
    const assistantMessage = await MessageModel.create({
      session_id: sessionId,
      user_id: userId,
      message_type: 'assistant',
      content: assistantResponse,
      referenced_documents: referencedDocuments
    });

    // 4. 更新会话最后活动时间
    await ChatSessionModel.updateLastActivity(sessionId);

    // 5. 如果是团队会话，通过Socket.io广播消息
    if (session.team_id) {
      const io = getIO();
      io.to(`team:${session.team_id}`).emit('new_message', {
        sessionId,
        message: assistantMessage
      });
    }

    res.json({
      userMessage,
      assistantMessage
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: '发送消息失败' });
  }
};

// 删除会话
export const deleteSession = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { sessionId } = req.params;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    // 验证会话所有权
    const session = await ChatSessionModel.findById(sessionId);
    if (!session) {
      return res.status(404).json({ error: '会话不存在' });
    }

    if (session.user_id !== userId) {
      return res.status(403).json({ error: '无权删除此会话' });
    }

    // 删除会话（级联删除消息）
    await ChatSessionModel.deleteSession(sessionId);

    res.json({ message: '会话已删除' });
  } catch (error) {
    console.error('Delete session error:', error);
    res.status(500).json({ error: '删除会话失败' });
  }
};

