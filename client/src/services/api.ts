import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios';

// 创建Axios实例
const api: AxiosInstance = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器 - 添加JWT Token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器 - 处理错误
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error: AxiosError) => {
    if (error.response) {
      // 服务器返回了错误响应
      const status = error.response.status;
      
      if (status === 401) {
        // 未授权，清除token并跳转到登录页
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
      
      if (status === 403) {
        console.error('无权访问');
      }
      
      if (status >= 500) {
        console.error('服务器错误');
      }
    }
    
    return Promise.reject(error);
  }
);

export default api;

// API方法封装

// 认证API
export const authAPI = {
  register: (email: string, password: string, username: string) => 
    api.post('/auth/register', { email, password, username }),
  
  login: (email: string, password: string) => 
    api.post('/auth/login', { email, password }),
  
  getProfile: () => 
    api.get('/auth/profile'),
};

// 团队API
export const teamAPI = {
  createTeam: (teamName: string) => 
    api.post('/teams', { team_name: teamName }),
  
  joinTeam: (inviteCode: string) => 
    api.post('/teams/join', { invite_code: inviteCode }),
  
  getMyTeams: () => 
    api.get('/teams'),
  
  getTeamDetails: (teamId: string) => 
    api.get(`/teams/${teamId}`),
  
  leaveTeam: (teamId: string) => 
    api.delete(`/teams/${teamId}/leave`),
  
  deleteTeam: (teamId: string) => 
    api.delete(`/teams/${teamId}`),
};

// 文档API
export const documentAPI = {
  uploadDocument: (formData: FormData) => 
    api.post('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  
  getMyDocuments: () => 
    api.get('/documents'),
  
  getTeamDocuments: (teamId: string) => 
    api.get(`/documents/team/${teamId}`),
  
  deleteDocument: (documentId: string) => 
    api.delete(`/documents/${documentId}`),
};

// 聊天API
export const chatAPI = {
  createSession: (teamId?: string, sessionType: 'solo' | 'team' = 'solo') => 
    api.post('/chat/sessions', { team_id: teamId, session_type: sessionType }),
  
  getMySessions: (sessionType?: 'solo' | 'team') => 
    api.get(`/chat/sessions${sessionType ? `?sessionType=${sessionType}` : ''}`),
  
  getSessionMessages: (sessionId: string, limit?: number, offset?: number) => 
    api.get(`/chat/sessions/${sessionId}/messages`, {
      params: { limit, offset }
    }),
  
  sendMessage: (sessionId: string, content: string) => 
    api.post(`/chat/sessions/${sessionId}/messages`, { content }),
  
  deleteSession: (sessionId: string) => 
    api.delete(`/chat/sessions/${sessionId}`),
};

// 任务API
export const taskAPI = {
  distributeTasks: (teamId: string, taskDocumentId: string) => 
    api.post(`/teams/${teamId}/tasks/distribute`, { taskDocumentId }),
  
  getTeamTasks: (teamId: string) => 
    api.get(`/teams/${teamId}/tasks`),
  
  claimTask: (taskId: string) => 
    api.post(`/tasks/${taskId}/claim`),
  
  submitTask: (taskId: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/tasks/${taskId}/submit`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  
  consolidateTasks: (teamId: string) => 
    api.post(`/teams/${teamId}/tasks/consolidate`),
  
  getTaskStatus: (teamId: string) => 
    api.get(`/teams/${teamId}/tasks/status`),
};

// 评估API
export const assessmentAPI = {
  uploadRubric: (file: File, teamId?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    if (teamId) formData.append('teamId', teamId);
    return api.post('/rubrics/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  
  assessDocument: (rubricId: string, submissionId: string) => 
    api.post('/assessments/evaluate', { rubricId, submissionId }),
  
  getMyAssessments: () => 
    api.get('/assessments'),
};

