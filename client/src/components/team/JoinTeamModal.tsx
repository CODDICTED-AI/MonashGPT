import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Alert
} from '@mui/material';
import { teamAPI } from '../../services/api';

interface JoinTeamModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const JoinTeamModal: React.FC<JoinTeamModalProps> = ({ open, onClose, onSuccess }) => {
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!inviteCode.trim()) {
      setError('请输入邀请码');
      return;
    }

    setLoading(true);

    try {
      await teamAPI.joinTeam(inviteCode);
      handleClose();
      onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.error || '加入团队失败，请检查邀请码是否正确');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setInviteCode('');
    setError('');
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>加入团队</DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ marginBottom: 2 }}>
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <TextField
            fullWidth
            label="邀请码"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
            required
            autoFocus
            margin="normal"
            helperText="输入团队邀请码"
          />
        </form>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>取消</Button>
        <Button onClick={handleSubmit} variant="contained" disabled={loading}>
          {loading ? '加入中...' : '加入'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default JoinTeamModal;

