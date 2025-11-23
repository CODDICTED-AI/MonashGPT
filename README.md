# MonashGPT - Complete Implementation

MonashGPT是一个基于文档的问答生成AI平台，集成了ChatGPT和LangGraph算法，提供团队协作功能。

## 技术栈

- **前端**: React.js + TypeScript
- **后端**: Node.js + Express.js + TypeScript
- **数据库**: PostgreSQL
- **AI集成**: OpenAI API (GPT-4) + LangChain
- **文件存储**: AWS S3（或类似的云存储）
- **认证**: JWT + OAuth2
- **实时通信**: Socket.io

## 项目结构

```
monashgpt/
├── client/              # React前端应用
│   ├── src/
│   │   ├── components/   # 组件
│   │   ├── pages/        # 页面
│   │   ├── services/     # API服务
│   │   ├── hooks/        # 自定义Hooks
│   │   ├── context/      # Context
│   │   └── types/        # TypeScript类型
│   └── package.json
├── server/               # Node.js后端
│   ├── src/
│   │   ├── config/       # 配置文件
│   │   ├── controllers/  # 控制器
│   │   ├── middleware/   # 中间件
│   │   ├── models/       # 数据模型
│   │   ├── routes/       # 路由
│   │   ├── services/     # 业务逻辑服务
│   │   ├── utils/        # 工具函数
│   │   └── types/        # TypeScript类型
│   ├── database/         # 数据库脚本
│   └── package.json
└── README.md
```

## 功能特性

### ✅ 已实现
- [x] 用户认证系统（注册/登录）
- [x] JWT Token认证
- [x] 团队创建和管理
- [x] 团队邀请码系统
- [x] 数据库架构设计
- [x] 后端项目结构
- [x] TypeScript配置

### 🚧 进行中
- [ ] 文档上传和处理
- [ ] RAG系统实现
- [ ] 聊天系统
- [ ] 任务分配功能
- [ ] 前端UI实现

### 📋 待实现
- [ ] Socket.io实时通信
- [ ] 任务整合功能
- [ ] 基于评分标准的评估功能
- [ ] 前端完整UI
- [ ] 测试套件
- [ ] 部署配置

## 快速开始

### 前置要求
- Node.js >= 16.0.0
- PostgreSQL >= 12.0
- npm 或 yarn

### 安装步骤

1. **克隆项目**
```bash
git clone <repository-url>
cd MonashGPT
```

2. **安装后端依赖**
```bash
cd server
npm install
```

3. **安装前端依赖**
```bash
cd ../client
npm install
```

4. **配置环境变量**

创建 `server/.env` 文件：
```
PORT=5000
DATABASE_URL=postgresql://user:password@localhost:5432/monashgpt
JWT_SECRET=your-secret-key-here
OPENAI_API_KEY=your-openai-api-key
AWS_ACCESS_KEY_ID=your-aws-key
AWS_SECRET_ACCESS_KEY=your-aws-secret
AWS_BUCKET_NAME=your-bucket-name
```

5. **设置数据库**
```bash
# 创建数据库
createdb monashgpt

# 运行数据库迁移
psql -U postgres -d monashgpt -f server/database/schema.sql
```

6. **启动开发服务器**

后端（终端1）：
```bash
cd server
npm run dev
```

前端（终端2）：
```bash
cd client
npm start
```

7. **访问应用**
- 前端: http://localhost:3000
- 后端API: http://localhost:5000

## API端点

### 认证
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `GET /api/auth/profile` - 获取用户信息（需要认证）

### 团队
- `POST /api/teams` - 创建团队
- `POST /api/teams/join` - 加入团队
- `GET /api/teams` - 获取我的团队
- `GET /api/teams/:teamId` - 获取团队详情
- `DELETE /api/teams/:teamId` - 删除团队
- `DELETE /api/teams/:teamId/leave` - 离开团队

## 开发计划

### Phase 1: 项目设置 ✅
- [x] 初始化项目
- [x] 配置TypeScript
- [x] 设置后端架构

### Phase 2: 数据库设计 ✅
- [x] 设计数据库表结构
- [x] 创建SQL脚本

### Phase 3: 后端实现 (进行中)
- [x] 用户认证系统
- [x] 团队管理
- [ ] 文档上传
- [ ] RAG系统
- [ ] 聊天系统
- [ ] Socket.io集成

### Phase 4: 前端实现 (待开始)
- [ ] 认证UI
- [ ] 仪表板
- [ ] 团队管理UI
- [ ] 聊天界面
- [ ] 文档管理

### Phase 5-8: 测试、部署、文档 (待开始)

## 许可证

MIT

## 贡献

欢迎提交Issue和Pull Request！

