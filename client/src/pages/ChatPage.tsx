import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import {
  Box,
  Paper,
  TextField,
  IconButton,
  Typography,
  List,
  ListItem,
  Avatar,
  CircularProgress
} from '@mui/material';
import { Send, Person, SmartToy } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { chatAPI } from '../services/api';
import { Message } from '../types';

const ChatPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { currentUser } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (sessionId) {
      loadMessages();
    }
  }, [sessionId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadMessages = async () => {
    try {
      setLoading(true);
      const response = await chatAPI.getSessionMessages(sessionId!);
      setMessages(response.data);
    } catch (error) {
      console.error('加载消息失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!inputValue.trim() || sending) return;

    const userMessage = inputValue.trim();
    setInputValue('');
    setSending(true);

    try {
      const response = await chatAPI.sendMessage(sessionId!, userMessage);
      if (response.data.userMessage && response.data.assistantMessage) {
        setMessages((prev) => [
          ...prev,
          response.data.userMessage,
          response.data.assistantMessage
        ]);
      }
    } catch (error) {
      console.error('发送消息失败:', error);
    } finally {
      setSending(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="100vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      {/* 头部 */}
      <Paper sx={{ padding: 2 }}>
        <Typography variant="h6">聊天</Typography>
      </Paper>

      {/* 消息列表 */}
      <Box sx={{ flex: 1, overflow: 'auto', padding: 2 }}>
        <List>
          {messages.map((message) => (
            <ListItem
              key={message.message_id}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: message.message_type === 'user' ? 'flex-end' : 'flex-start',
                marginBottom: 1
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  gap: 1,
                  maxWidth: '70%',
                  alignItems: 'flex-start'
                }}
              >
                <Avatar sx={{ bgcolor: message.message_type === 'user' ? 'primary.main' : 'secondary.main' }}>
                  {message.message_type === 'user' ? <Person /> : <SmartToy />}
                </Avatar>
                <Paper
                  sx={{
                    padding: 2,
                    bgcolor: message.message_type === 'user' ? 'primary.light' : 'grey.100'
                  }}
                >
                  <Typography variant="body1">{message.content}</Typography>
                  {message.referenced_documents && message.referenced_documents.length > 0 && (
                    <Box sx={{ marginTop: 1 }}>
                      <Typography variant="caption" color="textSecondary">
                        参考了 {message.referenced_documents.length} 个文档
                      </Typography>
                    </Box>
                  )}
                </Paper>
              </Box>
            </ListItem>
          ))}
          <div ref={messagesEndRef} />
        </List>

        {sending && (
          <Box display="flex" justifyContent="center" padding={2}>
            <CircularProgress size={24} />
          </Box>
        )}
      </Box>

      {/* 输入框 */}
      <Paper sx={{ padding: 2 }}>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <TextField
            fullWidth
            placeholder="输入消息..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            disabled={sending}
          />
          <IconButton
            color="primary"
            onClick={handleSend}
            disabled={sending || !inputValue.trim()}
          >
            <Send />
          </IconButton>
        </Box>
      </Paper>
    </Box>
  );
};

export default ChatPage;

