import { BACKEND_URL } from '@/app/lib/api';
import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export const getSocket = (): Socket => {
  socket ??= io(BACKEND_URL, { autoConnect: false });
  return socket;
};
