import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import * as UserModel from '../models/User';
import { hashPassword, comparePassword, generateToken } from '../utils/auth';

export const register = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { email, password, username } = req.body;

    // 验证输入
    if (!email || !password || !username) {
      return res.status(400).json({ error: '所有字段都是必需的' });
    }

    // 检查邮箱是否已存在
    const existingUser = await UserModel.findByEmail(email);
    if (existingUser) {
      return res.status(409).json({ error: '该邮箱已被注册' });
    }

    // 加密密码
    const password_hash = await hashPassword(password);

    // 创建用户
    const user = await UserModel.create({
      email,
      password_hash,
      username
    });

    // 生成token
    const token = generateToken(user.user_id, user.email);

    res.status(201).json({
      token,
      user: {
        userId: user.user_id,
        email: user.email,
        username: user.username
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: '注册失败' });
  }
};

export const login = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { email, password } = req.body;

    // 验证输入
    if (!email || !password) {
      return res.status(400).json({ error: '邮箱和密码都是必需的' });
    }

    // 查找用户
    const user = await UserModel.findByEmail(email);
    if (!user) {
      return res.status(401).json({ error: '邮箱或密码错误' });
    }

    // 验证密码
    const isValidPassword = await comparePassword(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: '邮箱或密码错误' });
    }

    // 生成token
    const token = generateToken(user.user_id, user.email);

    res.json({
      token,
      user: {
        userId: user.user_id,
        email: user.email,
        username: user.username
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: '登录失败' });
  }
};

export const getProfile = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    res.json({
      userId: user.user_id,
      email: user.email,
      username: user.username,
      createdAt: user.created_at
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: '获取用户信息失败' });
  }
};

