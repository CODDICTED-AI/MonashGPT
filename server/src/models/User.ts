import { pool } from '../config/database';

export interface User {
  user_id: string;
  email: string;
  password_hash: string;
  username: string;
  created_at: Date;
  updated_at: Date;
}

export interface CreateUserData {
  email: string;
  password_hash: string;
  username: string;
}

export const create = async (userData: CreateUserData): Promise<User> => {
  const query = `
    INSERT INTO users (email, password_hash, username)
    VALUES ($1, $2, $3)
    RETURNING user_id, email, password_hash, username, created_at, updated_at
  `;

  const result = await pool.query(query, [
    userData.email,
    userData.password_hash,
    userData.username
  ]);

  return result.rows[0];
};

export const findByEmail = async (email: string): Promise<User | null> => {
  const query = 'SELECT * FROM users WHERE email = $1';
  const result = await pool.query(query, [email]);
  return result.rows[0] || null;
};

export const findById = async (userId: string): Promise<User | null> => {
  const query = 'SELECT * FROM users WHERE user_id = $1';
  const result = await pool.query(query, [userId]);
  return result.rows[0] || null;
};

export const updatePassword = async (userId: string, newPasswordHash: string): Promise<void> => {
  const query = `
    UPDATE users 
    SET password_hash = $1, updated_at = CURRENT_TIMESTAMP
    WHERE user_id = $2
  `;
  await pool.query(query, [newPasswordHash, userId]);
};

