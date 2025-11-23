import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  TextField,
  IconButton,
  Typography,
  List,
  ListItem,
  Avatar,
  Paper,
  CircularProgress
} from '@mui/material';
import { Send, Person, SmartToy } from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { chatAPI } from '../../services/api';
import { Message } from '../../types';

interface ChatInterfaceProps {
  teamId?: string;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ teamId }) => {
  const { currentUser } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (sessionId) {
      loadMessages();
    }
  }, [sessionId]);

  useEffect(() => {
    createSession();
  }, [teamId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const createSession = async () => {
    try {
      const response = await chatAPI.createSession(teamId, teamId ? 'team' : 'solo');
      setSessionId(response.data.session_id);
    } catch (error) {
      console.error('创建会话失败:', error);
    }
  };

  const loadMessages = async () => {
    if (!sessionId) return;
    
    try {
      setLoading(true);
      const response = await chatAPI.getSessionMessages(sessionId);
      setMessages(response.data);
    } catch (error) {
      console.error('加载消息失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!inputValue.trim() || !sessionId || sending) return;

    const userMessage = inputValue.trim();
    setInputValue('');
    setSending(true);

    try {
      const response = await chatAPI.sendMessage(sessionId, userMessage);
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

  if (!sessionId || loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 200px)' }}>
      <Paper sx={{ padding: 2, marginBottom: 2 }}>
        <Typography variant="h6">团队聊天</Typography>
      </Paper>

      {/* 消息列表 */}
      <Box sx={{ flex: 1, overflow: 'auto', padding: 2 }}>
        <List>
          {messages.length === 0 ? (
            <Typography variant="body2" color="textSecondary" align="center" sx={{ padding: 4 }}>
              还没有消息，开始对话吧！
            </Typography>
          ) : (
            messages.map((message) => (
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
            ))
          )}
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
            multiline
            maxRows={4}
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

export default ChatInterface;

