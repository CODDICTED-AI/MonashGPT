import io, { Socket } from 'socket.io-client';

// Socket.io连接配置
let socket: Socket | null = null;

// 获取Socket实例
export const getSocket = (): Socket | null => {
  return socket;
};

// 初始化Socket连接
export const initializeSocket = (token: string, userId: string): Socket => {
  if (socket && socket.connected) {
    return socket;
  }

  const serverUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000';
  
  socket = io(serverUrl, {
    auth: {
      token: token,
      userId: userId
    },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: Infinity
  });

  socket.on('connect', () => {
    console.log('✅ Socket.io连接成功');
  });

  socket.on('disconnect', (reason) => {
    console.log('❌ Socket.io断开连接:', reason);
  });

  socket.on('connect_error', (error) => {
    console.error('Socket.io连接错误:', error);
  });

  return socket;
};

// 加入团队房间
export const joinTeamRoom = (teamId: string): void => {
  if (socket && socket.connected) {
    socket.emit('join_team', { teamId });
  }
};

// 离开团队房间
export const leaveTeamRoom = (teamId: string): void => {
  if (socket && socket.connected) {
    socket.emit('leave_team', { teamId });
  }
};

// 断开连接
export const disconnectSocket = (): void => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

// 监听事件
export const on = (eventName: string, callback: (...args: any[]) => void): void => {
  if (socket) {
    socket.on(eventName, callback);
  }
};

// 移除事件监听
export const off = (eventName: string, callback?: (...args: any[]) => void): void => {
  if (socket) {
    if (callback) {
      socket.off(eventName, callback);
    } else {
      socket.off(eventName);
    }
  }
};

// 发送事件
export const emit = (eventName: string, data: any): void => {
  if (socket && socket.connected) {
    socket.emit(eventName, data);
  }
};

export default socket;

