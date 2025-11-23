// TypeScript类型定义

export interface User {
  userId: string;
  email: string;
  username: string;
  createdAt?: Date;
}

export interface Team {
  team_id: string;
  team_name: string;
  invite_code: string;
  created_by: string;
  created_at: Date;
  is_active: boolean;
}

export interface TeamMember {
  id: string;
  team_id: string;
  user_id: string;
  role: string;
  joined_at: Date;
  username?: string;
  email?: string;
}

export interface Document {
  document_id: string;
  uploaded_by: string;
  team_id: string | null;
  file_name: string;
  file_url: string;
  file_type: string;
  file_size: number;
  is_team_shared: boolean;
  uploaded_at: Date;
  metadata?: any;
}

export interface ChatSession {
  session_id: string;
  user_id: string;
  team_id: string | null;
  session_type: 'solo' | 'team';
  created_at: Date;
  last_activity: Date;
}

export interface Message {
  message_id: string;
  session_id: string;
  user_id: string;
  message_type: 'user' | 'assistant';
  content: string;
  referenced_documents?: string[];
  created_at: Date;
}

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
  assigned_username?: string;
  assigned_email?: string;
}

export interface Rubric {
  rubric_id: string;
  team_id: string | null;
  uploaded_by: string;
  rubric_content: string;
  criteria: any;
  uploaded_at: Date;
}

export interface Assessment {
  assessment_id: string;
  rubric_id: string;
  submission_id: string | null;
  document_id: string | null;
  predicted_score: any;
  feedback: string;
  assessed_at: Date;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ApiError {
  error: string;
  message?: string;
}

