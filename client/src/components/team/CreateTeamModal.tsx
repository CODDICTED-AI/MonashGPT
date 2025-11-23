import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Alert,
  Box,
  Typography,
  IconButton,
  Tooltip
} from '@mui/material';
import { ContentCopy, Check } from '@mui/icons-material';
import { teamAPI } from '../../services/api';
import { Team } from '../../types';

interface CreateTeamModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const CreateTeamModal: React.FC<CreateTeamModalProps> = ({ open, onClose, onSuccess }) => {
  const [teamName, setTeamName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdTeam, setCreatedTeam] = useState<Team | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!teamName.trim()) {
      setError('请输入团队名称');
      return;
    }

    setLoading(true);

    try {
      const response = await teamAPI.createTeam(teamName);
      setCreatedTeam(response.data);
    } catch (err: any) {
      setError(err.response?.data?.error || '创建团队失败');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyInviteCode = async () => {
    if (createdTeam) {
      await navigator.clipboard.writeText(createdTeam.invite_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleClose = () => {
    setTeamName('');
    setError('');
    setCreatedTeam(null);
    onClose();
  };

  const handleFinish = () => {
    handleClose();
    onSuccess();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {createdTeam ? '团队创建成功！' : '创建新团队'}
      </DialogTitle>
      <DialogContent>
        {createdTeam ? (
          <Box>
            <Alert severity="success" sx={{ marginBottom: 2 }}>
              团队 {createdTeam.team_name} 创建成功！
            </Alert>
            
            <Typography variant="subtitle2" gutterBottom>
              邀请码
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <TextField
                fullWidth
                value={createdTeam.invite_code}
                InputProps={{ readOnly: true }}
                size="small"
              />
              <Tooltip title={copied ? '已复制！' : '复制邀请码'}>
                <IconButton onClick={handleCopyInviteCode}>
                  {copied ? <Check /> : <ContentCopy />}
                </IconButton>
              </Tooltip>
            </Box>
            
            <Typography variant="body2" color="textSecondary" sx={{ marginTop: 2 }}>
              将此邀请码分享给团队成员以加入团队
            </Typography>
          </Box>
        ) : (
          <Box>
            {error && (
              <Alert severity="error" sx={{ marginBottom: 2 }}>
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit}>
              <TextField
                fullWidth
                label="团队名称"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                required
                autoFocus
                margin="normal"
              />
            </form>
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        {createdTeam ? (
          <Button onClick={handleFinish} variant="contained">
            完成
          </Button>
        ) : (
          <>
            <Button onClick={handleClose}>取消</Button>
            <Button onClick={handleSubmit} variant="contained" disabled={loading}>
              {loading ? '创建中...' : '创建'}
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default CreateTeamModal;

