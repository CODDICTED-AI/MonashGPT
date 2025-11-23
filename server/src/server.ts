import express, { Application } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import http from 'http';
import { initializeSocketIO } from './config/socket';

// 加载环境变量
dotenv.config();

// 导入路由
import authRoutes from './routes/authRoutes';
import teamRoutes from './routes/teamRoutes';
import documentRoutes from './routes/documentRoutes';
import chatRoutes from './routes/chatRoutes';
import taskRoutes from './routes/taskRoutes';
import assessmentRoutes from './routes/assessmentRoutes';

const app: Application = express();
const httpServer = http.createServer(app);

// 初始化Socket.IO
initializeSocketIO(httpServer);

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'MonashGPT API is running' });
});

// API路由
app.use('/api/auth', authRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api', taskRoutes);
app.use('/api', assessmentRoutes);

// 404处理
app.use((req, res) => {
  res.status(404).json({ error: '未找到资源' });
});

// 错误处理
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({ error: '服务器内部错误' });
});

// 启动服务器
const PORT = process.env.PORT || 5000;

httpServer.listen(PORT, () => {
  console.log(`🚀 服务器运行在端口 ${PORT}`);
  console.log(`📝 健康检查: http://localhost:${PORT}/api/health`);
});

