import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Chip,
  Button,
  IconButton
} from '@mui/material';
import {
  CopyAll as CopyIcon,
  Logout as LeaveIcon
} from '@mui/icons-material';
import { teamAPI } from '../../services/api';
import { Team, TeamMember } from '../../types';

interface TeamDetailsProps {
  teamId: string;
}

const TeamDetails: React.FC<TeamDetailsProps> = ({ teamId }) => {
  const [team, setTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadTeamDetails();
  }, [teamId]);

  const loadTeamDetails = async () => {
    try {
      const response = await teamAPI.getTeamDetails(teamId);
      setTeam(response.data.team);
      setMembers(response.data.members);
    } catch (error) {
      console.error('加载团队详情失败:', error);
    }
  };

  const handleCopyInviteCode = async () => {
    if (team?.invite_code) {
      await navigator.clipboard.writeText(team.invite_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleLeaveTeam = async () => {
    if (!window.confirm('确定要离开此团队吗？')) return;
    
    try {
      await teamAPI.leaveTeam(teamId);
      window.location.href = '/dashboard';
    } catch (error) {
      console.error('离开团队失败:', error);
    }
  };

  if (!team) {
    return <Typography>加载中...</Typography>;
  }

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        {team.team_name}
      </Typography>

      <Typography variant="subtitle2" gutterBottom>
        邀请码
      </Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, marginBottom: 2 }}>
        <Typography variant="body1" sx={{ flex: 1 }}>
          {team.invite_code}
        </Typography>
        <IconButton size="small" onClick={handleCopyInviteCode}>
          {copied ? '✓' : <CopyIcon />}
        </IconButton>
      </Box>

      <Typography variant="subtitle2" gutterBottom>
        成员 ({members.length})
      </Typography>
      <List>
        {members.map((member) => (
          <ListItem key={member.id}>
            <ListItemAvatar>
              <Avatar>{member.username?.[0]?.toUpperCase()}</Avatar>
            </ListItemAvatar>
            <ListItemText
              primary={member.username}
              secondary={member.role === 'owner' ? '创建者' : '成员'}
            />
            {member.role === 'owner' && (
              <Chip label="Owner" size="small" color="primary" />
            )}
          </ListItem>
        ))}
      </List>

      <Button
        fullWidth
        variant="outlined"
        color="error"
        startIcon={<LeaveIcon />}
        onClick={handleLeaveTeam}
        sx={{ marginTop: 2 }}
      >
        离开团队
      </Button>
    </Box>
  );
};

export default TeamDetails;

