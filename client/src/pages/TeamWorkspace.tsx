import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  Tabs,
  Tab,
  Grid
} from '@mui/material';
import {
  Chat as ChatIcon,
  Description as DocumentIcon,
  Assignment as TaskIcon,
  People as PeopleIcon
} from '@mui/icons-material';
import TeamDetails from '../components/team/TeamDetails';
import DocumentList from '../components/document/DocumentList';
import FileUpload from '../components/document/FileUpload';
import TaskList from '../components/task/TaskList';
import ChatInterface from '../components/chat/ChatInterface';

const TeamWorkspace: React.FC = () => {
  const { teamId } = useParams<{ teamId: string }>();
  const [activeTab, setActiveTab] = useState(0);

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const tabs = [
    { label: '聊天', icon: <ChatIcon /> },
    { label: '文档', icon: <DocumentIcon /> },
    { label: '任务', icon: <TaskIcon /> },
    { label: '成员', icon: <PeopleIcon /> }
  ];

  return (
    <Box sx={{ display: 'flex', height: '100vh' }}>
      {/* 侧边栏 - 团队详情 */}
      <Paper sx={{ width: 280, padding: 2 }}>
        <TeamDetails teamId={teamId!} />
      </Paper>

      {/* 主内容区 */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* 标签页 */}
        <Paper>
          <Tabs value={activeTab} onChange={handleTabChange}>
            {tabs.map((tab, index) => (
              <Tab key={index} label={tab.label} icon={tab.icon} iconPosition="start" />
            ))}
          </Tabs>
        </Paper>

        {/* 内容区 */}
        <Box sx={{ flex: 1, overflow: 'auto', padding: 2 }}>
          {activeTab === 0 && <ChatInterface teamId={teamId!} />}
          {activeTab === 1 && (
            <Box>
              <FileUpload teamId={teamId} onUploadSuccess={() => window.location.reload()} />
              <Box sx={{ marginTop: 4 }}>
                <DocumentList teamId={teamId} />
              </Box>
            </Box>
          )}
          {activeTab === 2 && teamId && <TaskList teamId={teamId} />}
          {activeTab === 3 && <Typography>成员列表</Typography>}
        </Box>
      </Box>
    </Box>
  );
};

export default TeamWorkspace;

