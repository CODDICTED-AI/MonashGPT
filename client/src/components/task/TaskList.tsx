import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Chip,
  Button,
  LinearProgress,
  CircularProgress,
  Grid
} from '@mui/material';
import {
  CheckCircle,
  Assignment,
  HourglassEmpty
} from '@mui/icons-material';
import { taskAPI } from '../../services/api';
import { Task } from '../../types';

interface TaskListProps {
  teamId: string;
}

const TaskList: React.FC<TaskListProps> = ({ teamId }) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<any>(null);

  useEffect(() => {
    loadTasks();
    loadStatus();
  }, [teamId]);

  const loadTasks = async () => {
    try {
      setLoading(true);
      const response = await taskAPI.getTeamTasks(teamId);
      setTasks(response.data);
    } catch (error) {
      console.error('加载任务失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStatus = async () => {
    try {
      const response = await taskAPI.getTaskStatus(teamId);
      setStatus(response.data);
    } catch (error) {
      console.error('加载任务状态失败:', error);
    }
  };

  const handleClaimTask = async (taskId: string) => {
    try {
      await taskAPI.claimTask(taskId);
      loadTasks();
    } catch (error: any) {
      alert(error.response?.data?.error || '认领失败');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'success';
      case 'claimed': return 'warning';
      default: return 'default';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'completed': return '已完成';
      case 'claimed': return '进行中';
      default: return '未认领';
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" padding={3}>
        <CircularProgress />
      </Box>
    );
  }

  if (tasks.length === 0) {
    return (
      <Card>
        <CardContent>
          <Box textAlign="center" padding={4}>
            <Typography variant="h6" color="textSecondary">
              暂无任务
            </Typography>
            <Typography variant="body2" color="textSecondary">
              等待团队创建任务
            </Typography>
          </Box>
        </CardContent>
      </Card>
    );
  }

  return (
    <Box>
      {status && (
        <Card sx={{ marginBottom: 2 }}>
          <CardContent>
            <Typography variant="subtitle2" gutterBottom>
              任务进度: {status.completed} / {status.total}
            </Typography>
            <LinearProgress
              variant="determinate"
              value={status.progress || 0}
              sx={{ height: 8, borderRadius: 4 }}
            />
          </CardContent>
        </Card>
      )}

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
        {tasks.map((task) => (
          <Box key={task.task_id} sx={{ flex: '1 1 300px', maxWidth: '600px' }}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                  <Box>
                    <Chip
                      label={`任务 ${task.task_order} / ${task.total_tasks}`}
                      size="small"
                      sx={{ marginBottom: 1 }}
                    />
                    <Chip
                      label={getStatusLabel(task.status)}
                      color={getStatusColor(task.status) as any}
                      size="small"
                      sx={{ marginLeft: 1 }}
                    />
                  </Box>
                  {task.status === 'completed' ? (
                    <CheckCircle color="success" />
                  ) : task.status === 'claimed' ? (
                    <HourglassEmpty color="warning" />
                  ) : (
                    <Assignment color="disabled" />
                  )}
                </Box>

                <Typography variant="body2" sx={{ marginTop: 2, minHeight: 60 }}>
                  {task.task_content}
                </Typography>

                {task.assigned_to && (
                  <Typography variant="caption" color="textSecondary" sx={{ display: 'block', marginTop: 1 }}>
                    负责人: {task.assigned_username || '未知'}
                  </Typography>
                )}

                {task.status === 'unassigned' && (
                  <Button
                    fullWidth
                    variant="contained"
                    sx={{ marginTop: 2 }}
                    onClick={() => handleClaimTask(task.task_id)}
                  >
                    认领任务
                  </Button>
                )}
              </CardContent>
            </Card>
          </Box>
        ))}
      </Box>
    </Box>
  );
};

export default TaskList;

