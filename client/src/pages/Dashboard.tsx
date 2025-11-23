import React, { useState } from 'react';
import {
  Box,
  AppBar,
  Toolbar,
  Typography,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Button,
  Avatar,
  IconButton
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  People as PeopleIcon,
  Description as DescriptionIcon,
  Chat as ChatIcon,
  ExitToApp as ExitToAppIcon
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import ModeSelector from '../components/common/ModeSelector';
import TeamList from '../components/team/TeamList';
import QuickActions from '../components/common/QuickActions';

const drawerWidth = 280;

const Dashboard: React.FC = () => {
  const { currentUser, logout } = useAuth();
  const [mode, setMode] = useState<'solo' | 'team'>('solo');

  const handleModeChange = (newMode: 'solo' | 'team') => {
    setMode(newMode);
  };

  const drawer = (
    <Box sx={{ padding: 2 }}>
      <Typography variant="h6" gutterBottom>
        {currentUser?.username || '用户'}
      </Typography>
      <Typography variant="body2" color="textSecondary" gutterBottom>
        {currentUser?.email}
      </Typography>
      
      <Box sx={{ marginTop: 3 }}>
        <ModeSelector mode={mode} onModeChange={handleModeChange} />
      </Box>

      <List sx={{ marginTop: 2 }}>
        <ListItem>
          <ListItemIcon>
            <DashboardIcon />
          </ListItemIcon>
          <ListItemText primary="仪表板" />
        </ListItem>
        <ListItem>
          <ListItemIcon>
            <PeopleIcon />
          </ListItemIcon>
          <ListItemText primary="团队" />
        </ListItem>
        <ListItem>
          <ListItemIcon>
            <DescriptionIcon />
          </ListItemIcon>
          <ListItemText primary="文档" />
        </ListItem>
        <ListItem>
          <ListItemIcon>
            <ChatIcon />
          </ListItemIcon>
          <ListItemText primary="聊天" />
        </ListItem>
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', height: '100vh' }}>
      <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
        <Toolbar>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
            MonashGPT
          </Typography>
          <Avatar sx={{ marginRight: 2, width: 32, height: 32 }}>
            {currentUser?.username?.[0]?.toUpperCase()}
          </Avatar>
          <IconButton color="inherit" onClick={logout}>
            <ExitToAppIcon />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            boxSizing: 'border-box',
          },
        }}
      >
        <Toolbar />
        {drawer}
      </Drawer>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          padding: 3,
          paddingTop: 10,
          backgroundColor: '#f5f5f5',
        }}
      >
        <Typography variant="h4" gutterBottom>
          欢迎使用 MonashGPT
        </Typography>
        
        <QuickActions />

        {mode === 'team' && <TeamList />}
      </Box>
    </Box>
  );
};

export default Dashboard;

