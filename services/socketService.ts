import { io, Socket } from 'socket.io-client';
import { StaffMessage } from '../types';

type MessageCallback = (data: { conversationId: string; message: StaffMessage }) => void;
type PresenceCallback = (data: { conversationId: string; userId: string; online: boolean }) => void;

class SocketService {
  private socket: Socket | null = null;
  private messageCallbacks: MessageCallback[] = [];
  private presenceCallbacks: PresenceCallback[] = [];
  private _connected = false;

  get connected(): boolean {
    return this._connected;
  }

  connect(token: string): void {
    if (this.socket?.connected) return;

    this.socket = io('http://localhost:3001', {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
      timeout: 10000,
    });

    this.socket.on('connect', () => {
      this._connected = true;
    });

    this.socket.on('disconnect', () => {
      this._connected = false;
    });

    this.socket.on('connect_error', (err) => {
      console.warn('[Socket] Connection error:', err.message);
      this._connected = false;
    });

    this.socket.on('message:new', (data: { conversationId: string; message: StaffMessage }) => {
      this.messageCallbacks.forEach(cb => cb(data));
    });

    this.socket.on('presence:update', (data: { conversationId: string; userId: string; online: boolean }) => {
      this.presenceCallbacks.forEach(cb => cb(data));
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this._connected = false;
    this.messageCallbacks = [];
    this.presenceCallbacks = [];
  }

  joinConversation(conversationId: string): void {
    this.socket?.emit('join:conversation', { conversationId });
  }

  leaveConversation(conversationId: string): void {
    this.socket?.emit('leave:conversation', { conversationId });
  }

  sendMessage(conversationId: string, message: StaffMessage): void {
    this.socket?.emit('message:send', { conversationId, message });
  }

  onNewMessage(callback: MessageCallback): () => void {
    this.messageCallbacks.push(callback);
    return () => {
      this.messageCallbacks = this.messageCallbacks.filter(cb => cb !== callback);
    };
  }

  onPresenceChange(callback: PresenceCallback): () => void {
    this.presenceCallbacks.push(callback);
    return () => {
      this.presenceCallbacks = this.presenceCallbacks.filter(cb => cb !== callback);
    };
  }
}

export const socketService = new SocketService();
export default socketService;
