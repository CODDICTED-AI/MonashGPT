import { pool } from '../config/database';

export interface Rubric {
  rubric_id: string;
  team_id: string | null;
  uploaded_by: string;
  rubric_content: string;
  criteria: any;
  uploaded_at: Date;
}

export interface CreateRubricData {
  team_id?: string | null;
  uploaded_by: string;
  rubric_content: string;
  criteria: any;
}

// 创建评分标准
export const create = async (rubricData: CreateRubricData): Promise<Rubric> => {
  const query = `
    INSERT INTO rubrics (team_id, uploaded_by, rubric_content, criteria)
    VALUES ($1, $2, $3, $4)
    RETURNING *
  `;

  const result = await pool.query(query, [
    rubricData.team_id || null,
    rubricData.uploaded_by,
    rubricData.rubric_content,
    JSON.stringify(rubricData.criteria)
  ]);

  return result.rows[0];
};

// 根据ID查找评分标准
export const findById = async (rubricId: string): Promise<Rubric | null> => {
  const query = 'SELECT * FROM rubrics WHERE rubric_id = $1';
  const result = await pool.query(query, [rubricId]);
  return result.rows[0] || null;
};

// 根据团队查找评分标准
export const findByTeam = async (teamId: string): Promise<Rubric[]> => {
  const query = 'SELECT * FROM rubrics WHERE team_id = $1 ORDER BY uploaded_at DESC';
  const result = await pool.query(query, [teamId]);
  return result.rows;
};

// 根据用户查找评分标准
export const findByUser = async (userId: string): Promise<Rubric[]> => {
  const query = 'SELECT * FROM rubrics WHERE uploaded_by = $1 ORDER BY uploaded_at DESC';
  const result = await pool.query(query, [userId]);
  return result.rows;
};

