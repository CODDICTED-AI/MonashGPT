import { pool } from '../config/database';

export interface Task {
  task_id: string;
  team_id: string;
  task_content: string;
  task_order: number;
  total_tasks: number;
  assigned_to: string | null;
  status: string;
  created_at: Date;
  claimed_at: Date | null;
  completed_at: Date | null;
}

export interface CreateTaskData {
  team_id: string;
  task_content: string;
  task_order: number;
  total_tasks: number;
}

// 创建任务
export const create = async (taskData: CreateTaskData[]): Promise<Task[]> => {
  const tasks: Task[] = [];

  for (const data of taskData) {
    const query = `
      INSERT INTO tasks (team_id, task_content, task_order, total_tasks)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;

    const result = await pool.query(query, [
      data.team_id,
      data.task_content,
      data.task_order,
      data.total_tasks
    ]);

    tasks.push(result.rows[0]);
  }

  return tasks;
};

// 根据团队查找任务
export const findByTeam = async (teamId: string): Promise<Task[]> => {
  const query = `
    SELECT t.*, 
           u.username as assigned_username,
           u.email as assigned_email
    FROM tasks t
    LEFT JOIN users u ON t.assigned_to = u.user_id
    WHERE t.team_id = $1
    ORDER BY t.task_order ASC
  `;

  const result = await pool.query(query, [teamId]);
  return result.rows;
};

// 认领任务
export const claimTask = async (taskId: string, userId: string): Promise<Task> => {
  // 首先检查任务是否未分配
  const task = await pool.query('SELECT * FROM tasks WHERE task_id = $1', [taskId]);
  
  if (task.rows.length === 0) {
    throw new Error('任务不存在');
  }

  if (task.rows[0].assigned_to) {
    throw new Error('任务已被认领');
  }

  // 更新任务
  const updateQuery = `
    UPDATE tasks
    SET assigned_to = $1,
        status = 'claimed',
        claimed_at = CURRENT_TIMESTAMP
    WHERE task_id = $2
    RETURNING *
  `;

  const result = await pool.query(updateQuery, [userId, taskId]);
  return result.rows[0];
};

// 提交任务完成
export const submitTask = async (taskId: string, submissionFileUrl: string): Promise<void> => {
  const task = await pool.query('SELECT assigned_to FROM tasks WHERE task_id = $1', [taskId]);
  
  if (task.rows.length === 0) {
    throw new Error('任务不存在');
  }

  const assignedTo = task.rows[0].assigned_to;
  if (!assignedTo) {
    throw new Error('任务未被认领');
  }

  // 在task_submissions表中创建记录
  const submissionQuery = `
    INSERT INTO task_submissions (task_id, submitted_by, submission_file_url)
    VALUES ($1, $2, $3)
  `;

  await pool.query(submissionQuery, [taskId, assignedTo, submissionFileUrl]);

  // 更新任务状态
  const updateQuery = `
    UPDATE tasks
    SET status = 'completed',
        completed_at = CURRENT_TIMESTAMP
    WHERE task_id = $1
  `;

  await pool.query(updateQuery, [taskId]);
};

// 清除团队的所有任务
export const clearTeamTasks = async (teamId: string): Promise<void> => {
  await pool.query('DELETE FROM tasks WHERE team_id = $1', [teamId]);
};

