import React, { useState, useCallback } from 'react';
import {
  Box,
  Button,
  Typography,
  LinearProgress,
  Alert,
  Paper
} from '@mui/material';
import { CloudUpload as CloudUploadIcon } from '@mui/icons-material';
import { documentAPI } from '../../services/api';

interface FileUploadProps {
  teamId?: string;
  onUploadSuccess?: () => void;
}

const FileUpload: React.FC<FileUploadProps> = ({ teamId, onUploadSuccess }) => {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleFileSelect = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // 验证文件类型
    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain', 'text/markdown'];
    if (!allowedTypes.includes(file.type)) {
      setError('仅支持PDF、DOCX、TXT、MD格式');
      return;
    }

    // 验证文件大小（50MB）
    if (file.size > 50 * 1024 * 1024) {
      setError('文件大小不能超过50MB');
      return;
    }

    setUploading(true);
    setError('');
    setSuccess(false);
    setProgress(0);

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (teamId) {
        formData.append('teamId', teamId);
      }

      await documentAPI.uploadDocument(formData);
      
      setSuccess(true);
      setProgress(100);
      
      if (onUploadSuccess) {
        setTimeout(() => {
          onUploadSuccess();
          setSuccess(false);
        }, 2000);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || '上传失败');
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 2000);
    }
  }, [teamId, onUploadSuccess]);

  return (
    <Paper sx={{ padding: 3 }}>
      <Typography variant="h6" gutterBottom>
        上传文档
      </Typography>

      {error && (
        <Alert severity="error" sx={{ marginBottom: 2 }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ marginBottom: 2 }}>
          上传成功！
        </Alert>
      )}

      <Box sx={{ textAlign: 'center', padding: 4, border: '2px dashed #ccc', borderRadius: 2 }}>
        <CloudUploadIcon sx={{ fontSize: 48, color: 'text.secondary', marginBottom: 2 }} />
        <Typography variant="body1" gutterBottom>
          拖拽文件到此处或点击上传
        </Typography>
        <Typography variant="caption" color="textSecondary">
          支持PDF、DOCX、TXT、MD格式，最大50MB
        </Typography>

        <input
          accept=".pdf,.docx,.doc,.txt,.md"
          style={{ display: 'none' }}
          id="file-upload"
          type="file"
          onChange={handleFileSelect}
          disabled={uploading}
        />

        <label htmlFor="file-upload">
          <Button
            variant="contained"
            component="span"
            disabled={uploading}
            sx={{ marginTop: 2 }}
          >
            选择文件
          </Button>
        </label>

        {uploading && (
          <Box sx={{ marginTop: 2, width: '100%' }}>
            <LinearProgress variant="determinate" value={progress} />
            <Typography variant="caption" color="textSecondary">
              上传中... {Math.round(progress)}%
            </Typography>
          </Box>
        )}
      </Box>
    </Paper>
  );
};

export default FileUpload;

