import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  IconButton,
  Button,
  Grid,
  CircularProgress
} from '@mui/material';
import { GetApp, Delete, Description } from '@mui/icons-material';
import { documentAPI } from '../../services/api';
import { Document } from '../../types';

interface DocumentListProps {
  teamId?: string;
}

const DocumentList: React.FC<DocumentListProps> = ({ teamId }) => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDocuments();
  }, [teamId]);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const response = teamId 
        ? await documentAPI.getTeamDocuments(teamId)
        : await documentAPI.getMyDocuments();
      setDocuments(response.data);
    } catch (error) {
      console.error('加载文档列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (documentId: string) => {
    if (!window.confirm('确定要删除此文档吗？')) return;

    try {
      await documentAPI.deleteDocument(documentId);
      loadDocuments();
    } catch (error) {
      console.error('删除文档失败:', error);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" padding={3}>
        <CircularProgress />
      </Box>
    );
  }

  if (documents.length === 0) {
    return (
      <Card>
        <CardContent>
          <Box textAlign="center" padding={4}>
            <Description sx={{ fontSize: 48, color: 'text.secondary', marginBottom: 2 }} />
            <Typography variant="h6" color="textSecondary">
              暂无文档
            </Typography>
            <Typography variant="body2" color="textSecondary">
              上传你的第一个文档开始使用
            </Typography>
          </Box>
        </CardContent>
      </Card>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
      {documents.map((doc) => (
        <Box key={doc.document_id} sx={{ flex: '1 1 300px', maxWidth: '400px' }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="subtitle1" noWrap>
                    {doc.file_name}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {formatFileSize(doc.file_size)} · {new Date(doc.uploaded_at).toLocaleDateString()}
                  </Typography>
                  {doc.is_team_shared && (
                    <Typography variant="caption" color="primary">
                      团队共享
                    </Typography>
                  )}
                </Box>
                <Box>
                  <IconButton
                    size="small"
                    onClick={() => window.open(doc.file_url, '_blank')}
                  >
                    <GetApp />
                  </IconButton>
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => handleDelete(doc.document_id)}
                  >
                    <Delete />
                  </IconButton>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Box>
      ))}
    </Box>
  );
};

export default DocumentList;

