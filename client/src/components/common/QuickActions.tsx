import React from 'react';
import { Box, Button, Grid, Typography } from '@mui/material';
import {
  Chat as ChatIcon,
  AddCircle as AddCircleIcon,
  GroupAdd as GroupAddIcon
} from '@mui/icons-material';

const QuickActions: React.FC = () => {
  return (
    <Box sx={{ marginTop: 3 }}>
      <Typography variant="h6" gutterBottom>
        快速操作
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, marginTop: 1 }}>
        <Box sx={{ flex: '1 1 300px' }}>
          <Button
            fullWidth
            variant="outlined"
            size="large"
            startIcon={<ChatIcon />}
            sx={{ height: 80 }}
            onClick={() => window.location.href = '/chat/new'}
          >
            新建对话
          </Button>
        </Box>
        <Box sx={{ flex: '1 1 300px' }}>
          <Button
            fullWidth
            variant="outlined"
            size="large"
            startIcon={<AddCircleIcon />}
            sx={{ height: 80 }}
            onClick={() => window.location.href = '/documents/upload'}
          >
            上传文档
          </Button>
        </Box>
        <Box sx={{ flex: '1 1 300px' }}>
          <Button
            fullWidth
            variant="outlined"
            size="large"
            startIcon={<GroupAddIcon />}
            sx={{ height: 80 }}
            onClick={() => window.location.href = '/teams/create'}
          >
            创建团队
          </Button>
        </Box>
      </Box>
    </Box>
  );
};

export default QuickActions;

