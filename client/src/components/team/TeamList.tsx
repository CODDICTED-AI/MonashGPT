import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  List,
  ListItem,
  ListItemAvatar,
  Avatar,
  ListItemText,
  Button,
  CircularProgress
} from '@mui/material';
import { Group, Add } from '@mui/icons-material';
import { teamAPI } from '../../services/api';
import { Team } from '../../types';
import CreateTeamModal from './CreateTeamModal';
import JoinTeamModal from './JoinTeamModal';

const TeamList: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [joinModalOpen, setJoinModalOpen] = useState(false);

  useEffect(() => {
    fetchTeams();
  }, []);

  const fetchTeams = async () => {
    try {
      setLoading(true);
      const response = await teamAPI.getMyTeams();
      setTeams(response.data);
    } catch (error) {
      console.error('获取团队列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTeamCreated = () => {
    fetchTeams();
    setCreateModalOpen(false);
  };

  const handleTeamJoined = () => {
    fetchTeams();
    setJoinModalOpen(false);
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" padding={3}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ marginTop: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
        <Typography variant="h5">我的团队</Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setJoinModalOpen(true)}
          >
            加入团队
          </Button>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setCreateModalOpen(true)}
          >
            创建团队
          </Button>
        </Box>
      </Box>

      {teams.length === 0 ? (
        <Card>
          <CardContent>
            <Box textAlign="center" padding={4}>
              <Group sx={{ fontSize: 48, color: 'text.secondary', marginBottom: 2 }} />
              <Typography variant="h6" color="textSecondary">
                还没有团队
              </Typography>
              <Typography variant="body2" color="textSecondary">
                创建或加入一个团队开始协作
              </Typography>
            </Box>
          </CardContent>
        </Card>
      ) : (
        <List>
          {teams.map((team) => (
            <Card key={team.team_id} sx={{ marginBottom: 2 }}>
              <ListItem>
                <ListItemAvatar>
                  <Avatar sx={{ bgcolor: 'primary.main' }}>
                    <Group />
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary={team.team_name}
                  secondary={`邀请码: ${team.invite_code}`}
                />
                <Button
                  variant="outlined"
                  onClick={() => window.location.href = `/teams/${team.team_id}`}
                >
                  进入
                </Button>
              </ListItem>
            </Card>
          ))}
        </List>
      )}

      <CreateTeamModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={handleTeamCreated}
      />

      <JoinTeamModal
        open={joinModalOpen}
        onClose={() => setJoinModalOpen(false)}
        onSuccess={handleTeamJoined}
      />
    </Box>
  );
};

export default TeamList;

