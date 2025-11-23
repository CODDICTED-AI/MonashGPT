import { pool } from '../config/database';

// 生成随机邀请码
export const generateInviteCode = (length: number = 8): string => {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  
  return result;
};

// 检查邀请码是否唯一
export const isInviteCodeUnique = async (inviteCode: string): Promise<boolean> => {
  try {
    const result = await pool.query(
      'SELECT invite_code FROM teams WHERE invite_code = $1',
      [inviteCode]
    );
    return result.rows.length === 0;
  } catch (error) {
    console.error('Error checking invite code uniqueness:', error);
    return false;
  }
};

// 生成唯一的邀请码
export const generateUniqueInviteCode = async (): Promise<string> => {
  let inviteCode: string;
  let isUnique = false;
  let attempts = 0;
  const maxAttempts = 10;

  while (!isUnique && attempts < maxAttempts) {
    inviteCode = generateInviteCode();
    isUnique = await isInviteCodeUnique(inviteCode);
    attempts++;
  }

  if (!isUnique || !inviteCode!) {
    throw new Error('无法生成唯一的邀请码');
  }

  return inviteCode;
};

