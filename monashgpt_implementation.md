# MonashGPT - Complete Implementation Guide

## Project Overview
MonashGPT is a web-based generative AI platform that integrates ChatGPT and LangGraph algorithms to provide document-based Q&A functionality with team collaboration features.

## Technology Stack Recommendations
- **Frontend**: React.js with TypeScript
- **Backend**: Node.js with Express.js
- **Database**: PostgreSQL (user data, teams) + Vector Database (Pinecone/Weaviate for document embeddings)
- **AI Integration**: OpenAI API (GPT-4) + LangGraph
- **File Storage**: AWS S3 or similar cloud storage
- **Authentication**: JWT + OAuth2
- **Real-time Communication**: Socket.io for shared chat

---

## Phase 1: Project Setup & Infrastructure

### 1.1 Initialize Project Structure
**Task 1.1.1**: Create root project directory
- Create folder: `monashgpt/`
- Initialize git repository: `git init`
- Create `.gitignore` file with node_modules, .env, build directories

**Task 1.1.2**: Set up frontend project
- Navigate to root: `cd monashgpt`
- Create React app: `npx create-react-app client --template typescript`
- Install core dependencies:
  ```bash
  cd client
  npm install axios react-router-dom@6 socket.io-client
  npm install -D @types/react-router-dom
  ```

**Task 1.1.3**: Set up backend project
- Navigate to root: `cd ../`
- Create backend folder: `mkdir server && cd server`
- Initialize Node project: `npm init -y`
- Install dependencies:
  ```bash
  npm install express cors dotenv bcryptjs jsonwebtoken
  npm install multer aws-sdk socket.io pg
  npm install openai langchain @langchain/openai
  npm install -D typescript @types/node @types/express ts-node nodemon
  ```

**Task 1.1.4**: Configure TypeScript for backend
- Create `tsconfig.json`:
  ```json
  {
    "compilerOptions": {
      "target": "ES2020",
      "module": "commonjs",
      "outDir": "./dist",
      "rootDir": "./src",
      "strict": true,
      "esModuleInterop": true
    }
  }
  ```

**Task 1.1.5**: Create environment configuration files
- Create `server/.env.example`:
  ```
  PORT=5000
  DATABASE_URL=
  JWT_SECRET=
  OPENAI_API_KEY=
  AWS_ACCESS_KEY_ID=
  AWS_SECRET_ACCESS_KEY=
  AWS_BUCKET_NAME=
  ```
- Create actual `.env` file (not committed to git)

**Task 1.1.6**: Set up database
- Install PostgreSQL locally or use cloud service
- Create database: `CREATE DATABASE monashgpt;`
- Document connection string in `.env`

---

## Phase 2: Database Schema Design

### 2.1 Design Core Tables

**Task 2.1.1**: Create Users table schema
```sql
CREATE TABLE users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    username VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Task 2.1.2**: Create Teams table schema
```sql
CREATE TABLE teams (
    team_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    team_name VARCHAR(255) NOT NULL,
    invite_code VARCHAR(50) UNIQUE NOT NULL,
    created_by UUID REFERENCES users(user_id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT true
);
```

**Task 2.1.3**: Create Team_Members junction table
```sql
CREATE TABLE team_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    team_id UUID REFERENCES teams(team_id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
    role VARCHAR(50) DEFAULT 'member',
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(team_id, user_id)
);
```

**Task 2.1.4**: Create Documents table schema
```sql
CREATE TABLE documents (
    document_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    uploaded_by UUID REFERENCES users(user_id),
    team_id UUID REFERENCES teams(team_id) NULL,
    file_name VARCHAR(255) NOT NULL,
    file_url VARCHAR(500) NOT NULL,
    file_type VARCHAR(50) NOT NULL,
    file_size INTEGER NOT NULL,
    is_team_shared BOOLEAN DEFAULT false,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB
);
```

**Task 2.1.5**: Create Chat_Sessions table schema
```sql
CREATE TABLE chat_sessions (
    session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(user_id),
    team_id UUID REFERENCES teams(team_id) NULL,
    session_type VARCHAR(20) NOT NULL CHECK (session_type IN ('solo', 'team')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Task 2.1.6**: Create Messages table schema
```sql
CREATE TABLE messages (
    message_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES chat_sessions(session_id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(user_id),
    message_type VARCHAR(20) NOT NULL CHECK (message_type IN ('user', 'assistant')),
    content TEXT NOT NULL,
    referenced_documents UUID[],
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Task 2.1.7**: Create Tasks table schema (for task distribution feature)
```sql
CREATE TABLE tasks (
    task_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    team_id UUID REFERENCES teams(team_id) ON DELETE CASCADE,
    task_content TEXT NOT NULL,
    task_order INTEGER NOT NULL,
    total_tasks INTEGER NOT NULL,
    assigned_to UUID REFERENCES users(user_id) NULL,
    status VARCHAR(50) DEFAULT 'unassigned',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    claimed_at TIMESTAMP NULL,
    completed_at TIMESTAMP NULL
);
```

**Task 2.1.8**: Create Task_Submissions table schema
```sql
CREATE TABLE task_submissions (
    submission_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES tasks(task_id) ON DELETE CASCADE,
    submitted_by UUID REFERENCES users(user_id),
    submission_file_url VARCHAR(500) NOT NULL,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Task 2.1.9**: Create Document_Embeddings table schema
```sql
CREATE TABLE document_embeddings (
    embedding_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID REFERENCES documents(document_id) ON DELETE CASCADE,
    chunk_index INTEGER NOT NULL,
    chunk_text TEXT NOT NULL,
    embedding_vector VECTOR(1536),
    metadata JSONB
);
```
*Note: May require pgvector extension or use external vector database*

**Task 2.1.10**: Create Rubrics table schema
```sql
CREATE TABLE rubrics (
    rubric_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    team_id UUID REFERENCES teams(team_id) NULL,
    uploaded_by UUID REFERENCES users(user_id),
    rubric_content TEXT NOT NULL,
    criteria JSONB NOT NULL,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Task 2.1.11**: Create Assessments table schema
```sql
CREATE TABLE assessments (
    assessment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rubric_id UUID REFERENCES rubrics(rubric_id),
    submission_id UUID REFERENCES task_submissions(submission_id) NULL,
    document_id UUID REFERENCES documents(document_id) NULL,
    predicted_score JSONB NOT NULL,
    feedback TEXT,
    assessed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Task 2.1.12**: Create indexes for performance optimization
```sql
CREATE INDEX idx_team_members_team_id ON team_members(team_id);
CREATE INDEX idx_team_members_user_id ON team_members(user_id);
CREATE INDEX idx_documents_team_id ON documents(team_id);
CREATE INDEX idx_documents_user_id ON documents(uploaded_by);
CREATE INDEX idx_messages_session_id ON messages(session_id);
CREATE INDEX idx_tasks_team_id ON tasks(team_id);
CREATE INDEX idx_chat_sessions_team_id ON chat_sessions(team_id);
```

---

## Phase 3: Backend Core Architecture

### 3.1 Set Up Project Structure

**Task 3.1.1**: Create backend folder structure
```
server/
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── types/
│   └── server.ts
├── uploads/
└── package.json
```

**Task 3.1.2**: Create database configuration file
- Create `src/config/database.ts`
- Implement PostgreSQL connection pool
- Export db client for reuse
```typescript
import { Pool } from 'pg';
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});
```

**Task 3.1.3**: Create AWS S3 configuration file
- Create `src/config/aws.ts`
- Configure S3 client with credentials
- Export upload and download functions

**Task 3.1.4**: Create OpenAI configuration file
- Create `src/config/openai.ts`
- Initialize OpenAI client with API key
- Export client instance

---

### 3.2 Implement Authentication System

**Task 3.2.1**: Create User model
- Create `src/models/User.ts`
- Implement methods: `create`, `findByEmail`, `findById`, `updatePassword`
- Use parameterized queries to prevent SQL injection

**Task 3.2.2**: Create authentication utilities
- Create `src/utils/auth.ts`
- Implement `hashPassword` using bcryptjs
- Implement `comparePassword` for login verification
- Implement `generateToken` for JWT creation
- Implement `verifyToken` for JWT validation

**Task 3.2.3**: Create authentication middleware
- Create `src/middleware/auth.ts`
- Implement `authenticateToken` middleware
- Extract and verify JWT from Authorization header
- Attach user data to request object

**Task 3.2.4**: Create authentication controller
- Create `src/controllers/authController.ts`
- Implement `register` function:
  - Validate email and password
  - Check if email already exists
  - Hash password
  - Create user record
  - Generate JWT token
  - Return token and user data
- Implement `login` function:
  - Validate credentials
  - Find user by email
  - Compare password
  - Generate JWT token
  - Return token and user data
- Implement `getProfile` function:
  - Return authenticated user's profile

**Task 3.2.5**: Create authentication routes
- Create `src/routes/authRoutes.ts`
- Define POST `/api/auth/register`
- Define POST `/api/auth/login`
- Define GET `/api/auth/profile` (protected)

---

### 3.3 Implement Team Management System

**Task 3.3.1**: Create Team model
- Create `src/models/Team.ts`
- Implement `create(teamName, createdBy)`:
  - Generate unique invite code
  - Insert team record
  - Add creator as team member with 'owner' role
- Implement `findById(teamId)`
- Implement `findByInviteCode(inviteCode)`
- Implement `getTeamMembers(teamId)`
- Implement `addMember(teamId, userId)`
- Implement `removeMember(teamId, userId)`
- Implement `deleteTeam(teamId)`

**Task 3.3.2**: Create invite code generator utility
- Create `src/utils/inviteCode.ts`
- Implement function to generate random alphanumeric code (8-10 characters)
- Ensure uniqueness by checking database

**Task 3.3.3**: Create team controller
- Create `src/controllers/teamController.ts`
- Implement `createTeam`:
  - Validate team name
  - Create team with authenticated user as owner
  - Return team data with invite code
- Implement `joinTeam`:
  - Validate invite code
  - Check if team exists and is active
  - Check if user is already a member
  - Add user to team
  - Return team data
- Implement `getTeamDetails`:
  - Validate user is team member
  - Return team info and member list
- Implement `getMyTeams`:
  - Return all teams user is a member of
- Implement `leaveTeam`:
  - Check user is not the owner
  - Remove user from team
- Implement `deleteTeam`:
  - Verify user is owner
  - Delete team (cascade will remove members and related data)

**Task 3.3.4**: Create team routes
- Create `src/routes/teamRoutes.ts`
- Define POST `/api/teams` (create team)
- Define POST `/api/teams/join` (join with invite code)
- Define GET `/api/teams/:teamId` (get team details)
- Define GET `/api/teams` (get user's teams)
- Define DELETE `/api/teams/:teamId/leave` (leave team)
- Define DELETE `/api/teams/:teamId` (delete team)
- Apply authentication middleware to all routes

---

### 3.4 Implement File Upload System

**Task 3.4.1**: Set up Multer configuration
- Create `src/config/multer.ts`
- Configure file size limits (e.g., 50MB)
- Configure allowed file types (pdf, docx, txt, md, etc.)
- Set up temporary storage before S3 upload

**Task 3.4.2**: Create file upload utility
- Create `src/utils/fileUpload.ts`
- Implement `uploadToS3(file, userId, teamId?)`:
  - Generate unique filename with timestamp
  - Upload to S3
  - Return file URL
- Implement `deleteFromS3(fileUrl)`:
  - Extract key from URL
  - Delete file from S3

**Task 3.4.3**: Create Document model
- Create `src/models/Document.ts`
- Implement `create(documentData)`:
  - Store file metadata in database
  - Return document record
- Implement `findById(documentId)`
- Implement `findByUser(userId)`
- Implement `findByTeam(teamId)`
- Implement `delete(documentId)`:
  - Remove from database
  - Trigger S3 deletion
- Implement `getUserAccessibleDocuments(userId, teamId?)`:
  - Return user's own documents
  - If teamId provided, include team documents

**Task 3.4.4**: Create document controller
- Create `src/controllers/documentController.ts`
- Implement `uploadDocument`:
  - Use multer middleware for file parsing
  - Validate file type and size
  - Upload to S3
  - Create document record
  - If teamId provided, set is_team_shared = true
  - Return document metadata
- Implement `getUserDocuments`:
  - Return all documents accessible to user
- Implement `getTeamDocuments`:
  - Validate user is team member
  - Return team documents
- Implement `deleteDocument`:
  - Validate ownership or team membership
  - Delete from S3
  - Delete database record

**Task 3.4.5**: Create document routes
- Create `src/routes/documentRoutes.ts`
- Define POST `/api/documents/upload` (with multer middleware)
- Define GET `/api/documents` (get user's documents)
- Define GET `/api/documents/team/:teamId` (get team documents)
- Define DELETE `/api/documents/:documentId`
- Apply authentication middleware

---

### 3.5 Implement Document Processing & Embedding System

**Task 3.5.1**: Create document parser service
- Create `src/services/documentParser.ts`
- Implement `parseDocument(fileUrl, fileType)`:
  - For PDF: use pdf-parse library
  - For DOCX: use mammoth library
  - For TXT/MD: read as plain text
  - Return extracted text content

**Task 3.5.2**: Create text chunking utility
- Create `src/utils/textChunker.ts`
- Implement `chunkText(text, chunkSize=1000, overlap=200)`:
  - Split text into overlapping chunks
  - Maintain context between chunks
  - Return array of text chunks with metadata

**Task 3.5.3**: Create embedding generation service
- Create `src/services/embeddingService.ts`
- Implement `generateEmbedding(text)`:
  - Call OpenAI Embeddings API
  - Return embedding vector (1536 dimensions for text-embedding-ada-002)
- Implement `batchGenerateEmbeddings(textArray)`:
  - Process multiple texts efficiently
  - Return array of embeddings

**Task 3.5.4**: Create vector storage service
- Create `src/services/vectorStore.ts`
- Option A: If using pgvector:
  - Implement `storeEmbedding(documentId, chunkIndex, text, embedding)`
  - Implement `searchSimilar(queryEmbedding, limit, filters)`
- Option B: If using Pinecone/Weaviate:
  - Set up external vector DB connection
  - Implement similar methods

**Task 3.5.5**: Create document processing pipeline
- Create `src/services/documentProcessor.ts`
- Implement `processDocument(documentId)`:
  1. Fetch document metadata from database
  2. Parse document to extract text
  3. Chunk text into segments
  4. Generate embeddings for each chunk
  5. Store embeddings in vector database
  6. Update document status to 'processed'
  - Handle errors and mark document as 'failed' if necessary

**Task 3.5.6**: Integrate processing into upload workflow
- Modify document upload controller
- After successful upload, trigger `processDocument()` asynchronously
- Return immediate response to user (processing happens in background)
- Consider using job queue (Bull/BullMQ) for scalability

---

### 3.6 Implement RAG (Retrieval-Augmented Generation) System

**Task 3.6.1**: Create retrieval service
- Create `src/services/retrievalService.ts`
- Implement `retrieveRelevantChunks(query, userId, teamId?, topK=5)`:
  1. Generate embedding for user query
  2. Search vector database for similar chunks
  3. Filter by user access permissions (own documents + team documents)
  4. Return top K most relevant chunks with metadata

**Task 3.6.2**: Create context builder utility
- Create `src/utils/contextBuilder.ts`
- Implement `buildContext(relevantChunks, maxTokens=3000)`:
  - Combine retrieved chunks intelligently
  - Include document source information
  - Format for GPT consumption
  - Ensure total tokens don't exceed limit

**Task 3.6.3**: Create prompt template utility
- Create `src/utils/promptTemplates.ts`
- Define templates for different use cases:
  - `questionAnsweringPrompt(context, question)`
  - `taskDistributionPrompt(taskDocument, numMembers)`
  - `taskConsolidationPrompt(taskRequirements, submissions)`
  - `rubricGradingPrompt(rubric, submission)`

**Task 3.6.4**: Create LangGraph workflow service
- Create `src/services/langgraphService.ts`
- Implement basic RAG workflow:
  1. Query analysis node
  2. Document retrieval node
  3. Context building node
  4. Response generation node
  5. Answer validation node
- Use StateGraph from LangGraph
- Define state schema and transitions

**Task 3.6.5**: Create GPT service wrapper
- Create `src/services/gptService.ts`
- Implement `generateResponse(messages, temperature=0.7)`:
  - Call OpenAI Chat Completion API
  - Handle streaming responses (optional)
  - Return generated text
- Implement error handling and retries

---

### 3.7 Implement Chat System

**Task 3.7.1**: Create Chat Session model
- Create `src/models/ChatSession.ts`
- Implement `create(userId, teamId?, sessionType)`
- Implement `findById(sessionId)`
- Implement `findUserSessions(userId, sessionType?)`
- Implement `updateLastActivity(sessionId)`
- Implement `delete(sessionId)`

**Task 3.7.2**: Create Message model
- Create `src/models/Message.ts`
- Implement `create(messageData)`:
  - Store user/assistant messages
  - Store referenced document IDs
- Implement `getSessionMessages(sessionId, limit?, offset?)`
- Implement `deleteSessionMessages(sessionId)`

**Task 3.7.3**: Create chat controller
- Create `src/controllers/chatController.ts`
- Implement `createSession`:
  - Create new chat session (solo or team)
  - Return session ID
- Implement `getUserSessions`:
  - Return user's chat sessions
- Implement `getSessionHistory`:
  - Validate access permissions
  - Return paginated message history
- Implement `deleteSession`:
  - Validate ownership
  - Delete session and messages

**Task 3.7.4**: Create chat query handler
- Create `src/controllers/chatController.ts` -> `sendMessage`:
  1. Validate user has access to session
  2. Store user message in database
  3. Determine accessible documents (user's + team's if applicable)
  4. Call retrieval service to get relevant chunks
  5. Build context from retrieved chunks
  6. Call LangGraph workflow with context and query
  7. Extract document references from response
  8. Store assistant message with referenced documents
  9. Return response to user

**Task 3.7.5**: Implement key content flashback feature
- Modify response generation to highlight relevant sources
- Format response with clear citations:
  ```
  Answer: [content]
  
  Referenced from:
  - Document: [filename], Section: [chunk_info]
  ```
- Return document IDs and chunk indices with response

**Task 3.7.6**: Create chat routes
- Create `src/routes/chatRoutes.ts`
- Define POST `/api/chat/sessions` (create session)
- Define GET `/api/chat/sessions` (get user sessions)
- Define GET `/api/chat/sessions/:sessionId/messages` (get history)
- Define POST `/api/chat/sessions/:sessionId/messages` (send message)
- Define DELETE `/api/chat/sessions/:sessionId`
- Apply authentication middleware

---

### 3.8 Implement Real-Time Features with Socket.io

**Task 3.8.1**: Set up Socket.io server
- Create `src/config/socket.ts`
- Initialize Socket.io with Express server
- Configure CORS for client connection

**Task 3.8.2**: Implement Socket authentication
- Create authentication middleware for Socket.io
- Verify JWT token on connection
- Attach user data to socket object

**Task 3.8.3**: Create Socket event handlers
- Create `src/services/socketService.ts`
- Implement `onConnection(socket)`:
  - Handle user connection
  - Join user to their personal room
- Implement team room management:
  - `joinTeamRoom(socket, teamId)`
  - `leaveTeamRoom(socket, teamId)`
- Implement chat events:
  - `onNewMessage`: broadcast to team room
  - `onTyping`: broadcast typing indicator
  - `onDocumentUploaded`: notify team members

**Task 3.8.4**: Integrate Socket.io with chat controller
- Modify `sendMessage` in chat controller
- After storing message, emit to team room
- Broadcast new messages in real-time

**Task 3.8.5**: Integrate Socket.io with document uploads
- After document upload, emit event to team room
- Notify team members of new shared document

---

### 3.9 Implement Task Distribution Feature

**Task 3.9.1**: Create Task model
- Create `src/models/Task.ts`
- Implement `create(taskData)`:
  - Store task with order and content
- Implement `findByTeam(teamId)`
- Implement `claimTask(taskId, userId)`:
  - Update assigned_to and status
- Implement `submitTask(taskId, submissionData)`
- Implement `clearTeamTasks(teamId)`:
  - Delete existing tasks for new distribution

**Task 3.9.2**: Create task distribution service
- Create `src/services/taskDistributionService.ts`
- Implement `distributeTasks(taskDocumentId, teamId)`:
  1. Fetch task document content
  2. Parse and understand task requirements using GPT
  3. Get team member count
  4. Call GPT with prompt: "Divide this task into N equal subtasks"
  5. Parse GPT response to extract subtasks
  6. Clear existing tasks for this team
  7. Store new tasks in database
  8. Return task list

**Task 3.9.3**: Create task controller
- Create `src/controllers/taskController.ts`
- Implement `distributeTeamTasks`:
  - Validate user is team member
  - Validate task document exists
  - Call task distribution service
  - Broadcast task distribution to team via Socket.io
  - Return distributed tasks
- Implement `getTeamTasks`:
  - Validate team membership
  - Return tasks with assignment status
- Implement `claimTask`:
  - Validate task is unassigned
  - Validate user is team member
  - Assign task to user
  - Broadcast claim to team
  - Return updated task
- Implement `submitTaskCompletion`:
  - Validate task is claimed by user
  - Upload submission file
  - Mark task as completed
  - Broadcast completion to team
  - Return submission data

**Task 3.9.4**: Create task routes
- Create `src/routes/taskRoutes.ts`
- Define POST `/api/teams/:teamId/tasks/distribute`
- Define GET `/api/teams/:teamId/tasks`
- Define POST `/api/tasks/:taskId/claim`
- Define POST `/api/tasks/:taskId/submit`
- Apply authentication middleware

---

### 3.10 Implement Task Consolidation Feature

**Task 3.10.1**: Create consolidation service
- Create `src/services/taskConsolidationService.ts`
- Implement `consolidateSubmissions(teamId)`:
  1. Fetch all task submissions for team
  2. Fetch original task requirements document
  3. Parse all submission documents
  4. Build consolidation prompt with:
     - Original requirements
     - All team member submissions
     - Instructions to merge and polish
  5. Call GPT with extended context window
  6. Return consolidated document text

**Task 3.10.2**: Create consolidation controller
- Add to `src/controllers/taskController.ts`:
- Implement `consolidateTasks`:
  - Validate user is team member
  - Check all tasks are completed
  - Call consolidation service
  - Generate PDF/DOCX of consolidated result
  - Store as new document
  - Return consolidated document
- Implement `getConsolidationStatus`:
  - Return task completion status for team

**Task 3.10.3**: Add consolidation routes
- Add to `src/routes/taskRoutes.ts`:
- Define POST `/api/teams/:teamId/tasks/consolidate`
- Define GET `/api/teams/:teamId/tasks/status`

---

### 3.11 Implement Rubric-Based Assessment Feature

**Task 3.11.1**: Create Rubric model
- Create `src/models/Rubric.ts`
- Implement `create(rubricData)`:
  - Parse rubric document
  - Extract criteria structure
  - Store in database
- Implement `findById(rubricId)`
- Implement `findByTeam(teamId)`
- Implement `findByUser(userId)`

**Task 3.11.2**: Create rubric parser service
- Create `src/services/rubricParser.ts`
- Implement `parseRubric(rubricDocument)`:
  - Use GPT to extract grading criteria
  - Structure criteria as JSON:
    ```json
    {
      "criteria": [
        {
          "name": "Content Quality",
          "maxScore": 30,
          "description": "...",
          "levels": [...]
        }
      ]
    }
    ```
  - Return structured rubric

**Task 3.11.3**: Create assessment service
- Create `src/services/assessmentService.ts`
- Implement `assessSubmission(rubricId, submissionId)`:
  1. Fetch rubric criteria
  2. Fetch submission content
  3. Build assessment prompt with rubric and submission
  4. Call GPT to evaluate against each criterion
  5. Parse predicted scores and feedback
  6. Store assessment in database
  7. Return assessment results

**Task 3.11.4**: Create assessment controller
- Create `src/controllers/assessmentController.ts`
- Implement `uploadRubric`:
  - Upload rubric document
  - Parse rubric structure
  - Store rubric
  - Return rubric data
- Implement `assessDocument`:
  - Validate rubric exists
  - Validate user has access to document
  - Call assessment service
  - Return predicted score and feedback
- Implement `getUserAssessments`:
  - Return assessment history for user

**Task 3.11.5**: Create assessment routes
- Create `src/routes/assessmentRoutes.ts`
- Define POST `/api/rubrics/upload`
- Define POST `/api/assessments/evaluate`
- Define GET `/api/assessments`
- Apply authentication middleware

---

## Phase 4: Frontend Implementation

### 4.1 Set Up Frontend Architecture

**Task 4.1.1**: Create folder structure
```
client/src/
├── components/
│   ├── auth/
│   ├── chat/
│   ├── team/
│   ├── document/
│   ├── task/
│   └── common/
├── pages/
├── services/
├── hooks/
├── context/
├── types/
├── utils/
└── App.tsx
```

**Task 4.1.2**: Install UI library
- Install Material-UI or Ant Design:
  ```bash
  npm install @mui/material @emotion/react @emotion/styled
  ```
- Or: `npm install antd`

**Task 4.1.3**: Set up Axios configuration
- Create `src/services/api.ts`
- Configure base URL
- Add interceptors for JWT token
- Add error handling

**Task 4.1.4**: Set up Socket.io client
- Create `src/services/socket.ts`
- Initialize Socket.io client
- Add connection management
- Export socket instance

**Task 4.1.5**: Create type definitions
- Create `src/types/index.ts`
- Define interfaces for:
  - User
  - Team
  - Document
  - Message
  - ChatSession
  - Task
  - Rubric
  - Assessment

---

### 4.2 Implement Authentication UI

**Task 4.2.1**: Create Auth context
- Create `src/context/AuthContext.tsx`
- Implement AuthProvider with state:
  - currentUser
  - token
  - isAuthenticated
  - login(email, password)
  - register(email, password, username)
  - logout()
- Store token in localStorage
- Provide context to app

**Task 4.2.2**: Create Login component
- Create `src/components/auth/Login.tsx`
- Form with email and password fields
- Call AuthContext login method
- Handle errors and display messages
- Redirect to dashboard on success

**Task 4.2.3**: Create Register component
- Create `src/components/auth/Register.tsx`
- Form with email, username, and password fields
- Add password confirmation field
- Call AuthContext register method
- Handle validation errors
- Redirect to login or dashboard on success

**Task 4.2.4**: Create ProtectedRoute component
- Create `src/components/auth/ProtectedRoute.tsx`
- Check authentication status
- Redirect to login if not authenticated
- Render children if authenticated

**Task 4.2.5**: Set up routing
- Create `src/App.tsx` with React Router
- Define routes:
  - `/login` - Login page
  - `/register` - Register page
  - `/dashboard` - Main dashboard (protected)
  - `/teams/:teamId` - Team workspace (protected)
  - `/chat/:sessionId` - Chat interface (protected)

---

### 4.3 Implement Dashboard UI

**Task 4.3.1**: Create Dashboard layout
- Create `src/pages/Dashboard.tsx`
- Design layout with:
  - Navigation header
  - Sidebar for teams
  - Main content area
  - User profile section

**Task 4.3.2**: Create mode selector component
- Create `src/components/common/ModeSelector.tsx`
- Two buttons: "Solo Mode" and "Team Mode"
- Update UI based on selected mode
- Store mode in component state

**Task 4.3.3**: Create team list component
- Create `src/components/team/TeamList.tsx`
- Fetch user's teams on mount
- Display list of teams
- Click to navigate to team workspace

**Task 4.3.4**: Create quick actions panel
- Create `src/components/dashboard/QuickActions.tsx`
- Button: "New Solo Chat"
- Button: "Create Team"
- Button: "Join Team"

---

### 4.4 Implement Team Management UI

**Task 4.4.1**: Create Team Creation modal
- Create `src/components/team/CreateTeamModal.tsx`
- Form with team name input
- Call API to create team
- Display generated invite code
- Provide copy-to-clipboard functionality
- Close modal and refresh team list on success

**Task 4.4.2**: Create Join Team modal
- Create `src/components/team/JoinTeamModal.tsx`
- Input field for invite code
- Call API to join team
- Handle errors (invalid code, already member)
- Refresh team list on success

**Task 4.4.3**: Create Team Details component
- Create `src/components/team/TeamDetails.tsx`
- Display team name
- Display invite code with copy button
- List all team members
- Show member roles (owner/member)
- Leave team button (if not owner)
- Delete team button (if owner)

**Task 4.4.4**: Create Team Workspace page
- Create `src/pages/TeamWorkspace.tsx`
- Layout with:
  - Team details sidebar
  - Chat interface in center
  - Document panel on right
  - Task management section

---

### 4.5 Implement Document Management UI

**Task 4.5.1**: Create File Upload component
- Create `src/components/document/FileUpload.tsx`
- Drag-and-drop zone
- File input button
- Display file preview before upload
- Show upload progress bar
- Option to mark as "team shared" if in team mode
- Call API to upload file
- Handle success/error states

**Task 4.5.2**: Create Document List component
- Create `src/components/document/DocumentList.tsx`
- Fetch documents based on mode (solo/team)
- Display documents in grid or list view
- Show file name, type, size, upload date
- Click to preview/download
- Delete button with confirmation

**Task 4.5.3**: Create Document Preview modal
- Create `src/components/document/DocumentPreview.tsx`
- Display document metadata
- Show text preview for supported types
- Download button
- Delete button

**Task 4.5.4**: Integrate real-time document updates
- Listen to Socket.io events for new documents
- Update document list dynamically
- Show notification when team member uploads file

---

### 4.6 Implement Chat Interface UI

**Task 4.6.1**: Create Chat Session selector
- Create `src/components/chat/SessionSelector.tsx`
- List user's chat sessions
- Show session type (solo/team)
- Show last activity time
- Click to load session
- New session button

**Task 4.6.2**: Create Message List component
- Create `src/components/chat/MessageList.tsx`
- Display messages in conversation format
- Distinguish user vs assistant messages
- Show timestamps
- Show referenced documents with links
- Auto-scroll to bottom on new message
- Load more messages on scroll up (pagination)

**Task 4.6.3**: Create Message Input component
- Create `src/components/chat/MessageInput.tsx`
- Text area for typing message
- Send button
- Character/token counter
- Disable during processing
- Show "AI is thinking..." indicator

**Task 4.6.4**: Create Referenced Documents display
- Create `src/components/chat/ReferencedDocuments.tsx`
- Display in assistant messages
- Show document icon and name
- Click to view document details
- Highlight relevant sections

**Task 4.6.5**: Implement chat functionality
- Create `src/hooks/useChat.ts` custom hook
- State management for messages
- Function to send message via API
- Function to load session history
- Real-time message updates via Socket.io

**Task 4.6.6**: Create Chat Page
- Create `src/pages/ChatPage.tsx`
- Integrate all chat components
- Handle solo vs team mode
- Show appropriate documents panel

**Task 4.6.7**: Implement Key Content Flashback UI
- Enhance ReferencedDocuments component
- Highlight quoted sections in messages
- Add "View in Document" button
- Show document excerpt with context

---

### 4.7 Implement Task Distribution UI

**Task 4.7.1**: Create Task Distribution button
- Add to team chat header
- Create `src/components/task/DistributeTaskButton.tsx`
- Modal to select task document
- Confirm distribution action
- Show loading state during processing

**Task 4.7.2**: Create Task List component
- Create `src/components/task/TaskList.tsx`
- Fetch tasks for current team
- Display in card layout:
  - Task number (1 of N)
  - Task description
  - Assignment status
  - Claim button if unassigned
  - Submit button if claimed by current user
  - Assigned user name if claimed by others

**Task 4.7.3**: Create Task Card component
- Create `src/components/task/TaskCard.tsx`
- Display single task details
- Status badge (unassigned/claimed/completed)
- Action buttons based on status
- Show submission if completed

**Task 4.7.4**: Create Task Claim functionality
- Add click handler to claim button
- Call API to claim task
- Update UI optimistically
- Show error if task already claimed
- Real-time updates via Socket.io

**Task 4.7.5**: Create Task Submission modal
- Create `src/components/task/TaskSubmissionModal.tsx`
- File upload for completed work
- Text area for notes
- Submit button
- Call API to submit task completion

**Task 4.7.6**: Implement real-time task updates
- Listen to Socket.io events:
  - Task distribution
  - Task claimed
  - Task submitted
- Update task list dynamically
- Show notifications to team members

---

### 4.8 Implement Task Consolidation UI

**Task 4.8.1**: Create Consolidation Status component
- Create `src/components/task/ConsolidationStatus.tsx`
- Show progress bar (X of N tasks completed)
- List task completion status per member
- Enable consolidation button when all complete

**Task 4.8.2**: Create Consolidation button
- Add to task management section
- Disabled until all tasks submitted
- Trigger consolidation API call
- Show processing modal with progress

**Task 4.8.3**: Create Consolidated Result viewer
- Create `src/components/task/ConsolidatedResult.tsx`
- Display merged document
- Download button for PDF/DOCX
- Preview formatted content
- Option to regenerate consolidation

---

### 4.9 Implement Assessment UI

**Task 4.9.1**: Create Rubric Upload component
- Create `src/components/assessment/RubricUpload.tsx`
- File upload specifically for rubrics
- Parse and display rubric structure
- Save rubric for team or user

**Task 4.9.2**: Create Assessment Request button
- Add to document list and task submissions
- Create `src/components/assessment/AssessButton.tsx`
- Modal to select rubric
- Trigger assessment API call
- Show processing indicator

**Task 4.9.3**: Create Assessment Result component
- Create `src/components/assessment/AssessmentResult.tsx`
- Display predicted score by criterion
- Show total score
- Display detailed feedback
- Visual breakdown (charts/progress bars)
- Option to download report

**Task 4.9.4**: Create Assessment History component
- Create `src/components/assessment/AssessmentHistory.tsx`
- List all past assessments
- Filter by date, document, score
- Click to view full assessment details

**Task 4.9.5**: Integrate assessment into workflows
- Add assess button to:
  - Solo document uploads
  - Task submissions
  - Consolidated team documents
- Store assessment results
- Allow re-assessment with updated rubric

---

### 4.10 Implement UI Polish & UX Enhancements

**Task 4.10.1**: Create Loading states
- Create `src/components/common/LoadingSpinner.tsx`
- Skeleton loaders for lists
- Progress indicators for uploads
- "AI is processing..." animations

**Task 4.10.2**: Create Error handling UI
- Create `src/components/common/ErrorBoundary.tsx`
- Toast notifications for errors
- Inline error messages in forms
- Retry buttons for failed operations

**Task 4.10.3**: Create Notification system
- Create `src/components/common/NotificationCenter.tsx`
- Real-time notifications via Socket.io
- Types:
  - New team member joined
  - Document uploaded
  - Task claimed/completed
  - Message received (when not in chat)
- Mark as read functionality
- Notification history

**Task 4.10.4**: Implement responsive design
- Add mobile breakpoints
- Collapsible sidebars
- Mobile-friendly navigation
- Touch-friendly buttons and inputs

**Task 4.10.5**: Add keyboard shortcuts
- Enter to send message
- Ctrl/Cmd + K for search
- Esc to close modals
- Arrow keys for navigation

**Task 4.10.6**: Implement dark mode (optional)
- Create theme context
- Toggle button in header
- Store preference in localStorage
- Apply theme to all components

**Task 4.10.7**: Add accessibility features
- ARIA labels on interactive elements
- Keyboard navigation support
- Screen reader friendly
- High contrast mode
- Focus indicators

---

## Phase 5: Testing & Quality Assurance

### 5.1 Backend Testing

**Task 5.1.1**: Set up testing framework
- Install Jest and Supertest:
  ```bash
  npm install -D jest @types/jest supertest @types/supertest
  ```
- Create `jest.config.js`

**Task 5.1.2**: Write authentication tests
- Create `src/__tests__/auth.test.ts`
- Test user registration
- Test user login
- Test token validation
- Test invalid credentials
- Test duplicate email registration

**Task 5.1.3**: Write team management tests
- Create `src/__tests__/team.test.ts`
- Test team creation
- Test joining team with invite code
- Test invalid invite code
- Test team member permissions
- Test team deletion

**Task 5.1.4**: Write document upload tests
- Create `src/__tests__/document.test.ts`
- Test file upload
- Test file type validation
- Test file size limits
- Test team document sharing
- Test document access permissions

**Task 5.1.5**: Write chat functionality tests
- Create `src/__tests__/chat.test.ts`
- Test session creation
- Test message sending
- Test message retrieval
- Test document referencing in responses
- Test RAG context retrieval

**Task 5.1.6**: Write task distribution tests
- Create `src/__tests__/task.test.ts`
- Test task distribution algorithm
- Test task claiming
- Test task submission
- Test consolidation logic

**Task 5.1.7**: Write assessment tests
- Create `src/__tests__/assessment.test.ts`
- Test rubric parsing
- Test score prediction
- Test feedback generation

**Task 5.1.8**: Run all backend tests
- Execute: `npm test`
- Aim for >80% code coverage
- Fix failing tests

---

### 5.2 Frontend Testing

**Task 5.2.1**: Set up frontend testing
- Install React Testing Library:
  ```bash
  npm install -D @testing-library/react @testing-library/jest-dom @testing-library/user-event
  ```

**Task 5.2.2**: Write component tests
- Test authentication components
- Test team management components
- Test chat interface
- Test document upload
- Test task components

**Task 5.2.3**: Write integration tests
- Test complete user flows:
  - Registration → Team creation → Document upload → Chat
  - Join team → View shared documents → Claim task → Submit
  - Upload rubric → Request assessment → View results

**Task 5.2.4**: Run frontend tests
- Execute: `npm test`
- Fix failing tests

---

### 5.3 End-to-End Testing

**Task 5.3.1**: Set up E2E testing framework
- Install Playwright or Cypress:
  ```bash
  npm install -D @playwright/test
  ```

**Task 5.3.2**: Write E2E test scenarios
- Create `e2e/auth.spec.ts`: User registration and login flow
- Create `e2e/team.spec.ts`: Team creation and joining
- Create `e2e/chat.spec.ts`: Solo and team chat workflows
- Create `e2e/task.spec.ts`: Complete task distribution workflow
- Create `e2e/assessment.spec.ts`: Assessment workflow

**Task 5.3.3**: Run E2E tests
- Execute: `npx playwright test`
- Review test results
- Fix critical issues

---

### 5.4 Performance Testing

**Task 5.4.1**: Test document processing performance
- Upload large documents (10MB, 20MB, 50MB)
- Measure processing time
- Optimize chunking and embedding generation
- Implement caching where appropriate

**Task 5.4.2**: Test concurrent user load
- Use tools like Apache JMeter or Artillery
- Simulate 50+ concurrent users
- Test API response times
- Identify bottlenecks
- Optimize database queries
- Add database indexing

**Task 5.4.3**: Test vector search performance
- Query with various complexity levels
- Measure retrieval speed
- Optimize vector database configuration
- Consider caching frequently accessed embeddings

**Task 5.4.4**: Test real-time messaging performance
- Test with multiple team members
- Measure message latency
- Ensure Socket.io scales properly
- Consider Redis adapter for Socket.io if needed

---

### 5.5 Security Testing

**Task 5.5.1**: Audit authentication security
- Test JWT token expiration
- Test password hashing strength
- Test for session hijacking vulnerabilities
- Implement rate limiting on auth endpoints

**Task 5.5.2**: Test authorization
- Verify users can't access other users' data
- Verify team document isolation
- Test permission boundaries
- Attempt privilege escalation attacks

**Task 5.5.3**: Test input validation
- SQL injection attempts
- XSS attack vectors
- File upload exploits (malicious files)
- Command injection in filenames

**Task 5.5.4**: Implement security headers
- Add helmet.js to Express:
  ```bash
  npm install helmet
  ```
- Configure CSP, HSTS, X-Frame-Options

**Task 5.5.5**: Test API rate limiting
- Implement rate limiting with express-rate-limit
- Test limits are enforced
- Return appropriate error messages

---

## Phase 6: Deployment & DevOps

### 6.1 Prepare for Production

**Task 6.1.1**: Environment configuration
- Create production `.env` file
- Set up environment variables on hosting platform
- Configure separate environments (dev, staging, prod)

**Task 6.1.2**: Database migration setup
- Install migration tool:
  ```bash
  npm install node-pg-migrate
  ```
- Create migration files for all tables
- Document migration process

**Task 6.1.3**: Build optimization
- Configure production build for React
- Enable code splitting
- Optimize bundle size
- Configure CDN for static assets

**Task 6.1.4**: Set up logging
- Install Winston or Pino for backend logging
- Configure log levels (error, warn, info, debug)
- Set up log rotation
- Configure error tracking (Sentry)

**Task 6.1.5**: Configure monitoring
- Set up health check endpoint: `/api/health`
- Monitor API response times
- Track error rates
- Set up alerts for critical failures

---

### 6.2 Database Deployment

**Task 6.2.1**: Choose database hosting
- Options: AWS RDS, Heroku Postgres, DigitalOcean
- Provision production database
- Configure connection pooling
- Set up automated backups

**Task 6.2.2**: Run database migrations
- Execute migration scripts
- Verify all tables created correctly
- Create initial admin user (if needed)

**Task 6.2.3**: Set up vector database
- If using pgvector: Install extension
- If using Pinecone/Weaviate: Create index
- Configure connection in production

---

### 6.3 Backend Deployment

**Task 6.3.1**: Choose hosting platform
- Options: AWS EC2, Heroku, DigitalOcean, Railway
- Set up server instance
- Configure firewall rules

**Task 6.3.2**: Set up CI/CD pipeline
- Create GitHub Actions workflow or use platform CI/CD
- Define build steps:
  1. Install dependencies
  2. Run tests
  3. Build TypeScript
  4. Deploy to server
- Configure automatic deployments on push to main branch

**Task 6.3.3**: Deploy backend
- Build production bundle: `npm run build`
- Transfer files to server
- Install production dependencies
- Start server with PM2 or similar process manager
- Configure reverse proxy (Nginx)

**Task 6.3.4**: Configure SSL/TLS
- Obtain SSL certificate (Let's Encrypt)
- Configure HTTPS
- Redirect HTTP to HTTPS

---

### 6.4 Frontend Deployment

**Task 6.4.1**: Choose hosting platform
- Options: Vercel, Netlify, AWS S3 + CloudFront, GitHub Pages
- Configure project for platform

**Task 6.4.2**: Update API endpoints
- Set production API URL in environment variables
- Configure CORS on backend to allow frontend domain

**Task 6.4.3**: Build and deploy frontend
- Run production build: `npm run build`
- Deploy to hosting platform
- Configure custom domain (if applicable)
- Set up CDN for static assets

**Task 6.4.4**: Test production deployment
- Verify all features work in production
- Test on different devices and browsers
- Check performance metrics
- Monitor for errors

---

### 6.5 Storage Deployment

**Task 6.5.1**: Set up AWS S3 bucket
- Create production S3 bucket
- Configure bucket policies
- Set up CORS configuration
- Enable versioning (optional)

**Task 6.5.2**: Configure CDN
- Set up CloudFront distribution
- Configure caching rules
- Set up custom domain for assets

---

## Phase 7: Documentation & Maintenance

### 7.1 Technical Documentation

**Task 7.1.1**: Write API documentation
- Document all endpoints
- Include request/response examples
- Document authentication requirements
- Use Swagger/OpenAPI specification

**Task 7.1.2**: Write database schema documentation
- Document all tables and relationships
- Explain column purposes
- Document indexes and constraints

**Task 7.1.3**: Write architecture documentation
- Create system architecture diagram
- Document data flow
- Explain RAG pipeline
- Document LangGraph workflows

**Task 7.1.4**: Write deployment documentation
- Document deployment process
- Include environment variables
- Document backup procedures
- Document scaling strategies

---

### 7.2 User Documentation

**Task 7.2.1**: Write user guide
- Getting started tutorial
- Solo mode guide
- Team collaboration guide
- Task distribution guide
- Assessment feature guide

**Task 7.2.2**: Create video tutorials (optional)
- Screen recordings of key features
- Walkthrough of common workflows

**Task 7.2.3**: Write FAQ document
- Common issues and solutions
- Tips for best results
- Troubleshooting guide

---

### 7.3 Maintenance Plan

**Task 7.3.1**: Set up monitoring dashboard
- Monitor server health
- Track API usage
- Monitor error rates
- Track user growth

**Task 7.3.2**: Plan regular maintenance
- Schedule database backups
- Plan for dependency updates
- Security patch schedule
- Performance optimization reviews

**Task 7.3.3**: Establish feedback collection
- Implement in-app feedback form
- Set up user surveys
- Monitor user satisfaction
- Plan feature improvements

---

## Phase 8: Advanced Features & Optimization

### 8.1 Performance Optimization

**Task 8.1.1**: Implement caching strategy
- Redis for session storage
- Cache frequently accessed documents
- Cache embedding search results
- Cache GPT responses for identical queries

**Task 8.1.2**: Optimize database queries
- Add missing indexes
- Optimize N+1 query problems
- Implement query result caching
- Use connection pooling efficiently

**Task 8.1.3**: Implement lazy loading
- Lazy load chat history
- Paginate document lists
- Infinite scroll for messages

**Task 8.1.4**: Optimize embedding generation
- Batch process documents
- Use job queue (Bull/BullMQ)
- Parallel processing where safe

---

### 8.2 Enhanced Features

**Task 8.2.1**: Implement search functionality
- Search within documents
- Search chat history
- Search teams and members
- Full-text search implementation

**Task 8.2.2**: Add document annotation feature
- Highlight text in documents
- Add comments to specific sections
- Share annotations with team

**Task 8.2.3**: Implement export features
- Export chat history as PDF
- Export assessments as reports
- Export task distributions

**Task 8.2.4**: Add analytics dashboard
- User usage statistics
- Team activity metrics
- Document usage analytics
- Assessment score trends

---

## Validation Checklist

### Logic Validation Points

✅ **Authentication Flow**
- User registers → Hash password → Store in DB → Generate JWT → Return token
- User logs in → Verify credentials → Generate JWT → Return token
- Protected routes → Verify JWT → Allow access or reject

✅ **Team Workflow**
- Create team → Generate unique invite code → Add creator as owner
- Join team → Validate invite code → Check not already member → Add to team
- Team isolation → Users only see teams they're members of

✅ **Document Access Control**
- Solo mode → User only accesses their own documents
- Team mode → User accesses own documents + team shared documents
- Upload with team ID → Mark as shared → All team members can access

✅ **RAG Pipeline**
- Upload document → Parse text → Chunk → Generate embeddings → Store
- User query → Generate query embedding → Search similar chunks → Filter by access → Retrieve
- Build context → Send to GPT with query → Generate response → Reference sources

✅ **Task Distribution Logic**
- Upload task doc → Parse requirements → Get team size (N) → Call GPT to split into N tasks
- Store tasks with order → All start unassigned
- Member claims → Update assignment → Notify team
- All tasks completed → Enable consolidation

✅ **Task Consolidation Logic**
- Check all tasks submitted → Retrieve all submissions → Retrieve original requirements
- Build prompt with all content → Call GPT → Generate merged document
- Save consolidated output → Make available to all team members

✅ **Assessment Logic**
- Upload rubric → Parse criteria → Store structure
- Request assessment → Retrieve rubric + submission → Build evaluation prompt
- Call GPT → Parse scores per criterion → Generate feedback → Store assessment

✅ **Real-time Updates**
- User connects → Authenticate → Join personal room + team rooms
- Event occurs → Emit to appropriate room → All connected clients receive update
- Message sent in team chat → Broadcast to team room → Update all team members' UI

---

## Potential Issues & Mitigations

### Issue 1: OpenAI API Rate Limits
**Mitigation**: 
- Implement request queuing
- Add exponential backoff retry logic
- Cache common responses
- Consider upgrading to higher tier

### Issue 2: Large Document Processing Timeout
**Mitigation**:
- Process asynchronously with job queue
- Show progress indicator to user
- Split very large documents into smaller chunks
- Set appropriate timeout limits

### Issue 3: Vector Search Accuracy
**Mitigation**:
- Fine-tune chunk size and overlap
- Experiment with different embedding models
- Implement hybrid search (keyword + semantic)
- Allow users to provide feedback on relevance

### Issue 4: Concurrent Task Claiming
**Mitigation**:
- Use database transactions with row locking
- Implement optimistic locking
- Return clear error messages
- Refresh task list immediately

### Issue 5: Team Invite Code Collision
**Mitigation**:
- Generate sufficiently long codes (8-10 chars)
- Check uniqueness before saving
- Retry generation if collision occurs

### Issue 6: Socket.io Connection Issues
**Mitigation**:
- Implement automatic reconnection
- Queue messages during disconnection
- Show connection status to user
- Fallback to polling for updates

### Issue 7: File Upload Failures
**Mitigation**:
- Implement chunked uploads for large files
- Add retry logic
- Show detailed error messages
- Validate file types on both client and server

### Issue 8: GPT Response Quality Issues
**Mitigation**:
- Carefully craft prompts with examples
- Implement response validation
- Allow users to regenerate responses
- Fine-tune temperature and parameters

---

## Estimated Timeline

- **Phase 1-2**: Project Setup & Database (1 week)
- **Phase 3**: Backend Core (3-4 weeks)
- **Phase 4**: Frontend Implementation (3-4 weeks)
- **Phase 5**: Testing (2 weeks)
- **Phase 6**: Deployment (1 week)
- **Phase 7**: Documentation (1 week)
- **Phase 8**: Optimization (Ongoing)

**Total Estimated Time**: 11-13 weeks for MVP

---

## Success Criteria

✅ Users can register and authenticate securely
✅ Users can create teams and invite members
✅ Documents can be uploaded and shared within teams
✅ RAG system accurately retrieves relevant document content
✅ Chat provides contextual responses based on uploaded documents
✅ Task distribution divides work fairly among team members
✅ Task consolidation merges submissions coherently
✅ Assessment provides accurate scores based on rubrics
✅ Real-time updates work reliably across team members
✅ System handles 50+ concurrent users without performance degradation
✅ All security vulnerabilities addressed
✅ Comprehensive documentation completed

---

## Next Steps After MVP

1. Collect user feedback
2. Implement advanced search features
3. Add multilingual support
4. Implement mobile applications
5. Add more AI models (Claude, Gemini)
6. Implement version control for documents
7. Add calendar integration for deadlines
8. Implement notification preferences
9. Add team analytics and insights
10. Implement plugin system for extensibility