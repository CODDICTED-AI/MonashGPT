import React from 'react';
import { Box, Button, Typography } from '@mui/material';
import { Person, Group } from '@mui/icons-material';

interface ModeSelectorProps {
  mode: 'solo' | 'team';
  onModeChange: (mode: 'solo' | 'team') => void;
}

const ModeSelector: React.FC<ModeSelectorProps> = ({ mode, onModeChange }) => {
  return (
    <Box>
      <Typography variant="subtitle2" gutterBottom color="textSecondary">
        模式选择
      </Typography>
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button
          variant={mode === 'solo' ? 'contained' : 'outlined'}
          startIcon={<Person />}
          onClick={() => onModeChange('solo')}
          sx={{ flex: 1 }}
        >
          个人模式
        </Button>
        <Button
          variant={mode === 'team' ? 'contained' : 'outlined'}
          startIcon={<Group />}
          onClick={() => onModeChange('team')}
          sx={{ flex: 1 }}
        >
          团队模式
        </Button>
      </Box>
    </Box>
  );
};

export default ModeSelector;

