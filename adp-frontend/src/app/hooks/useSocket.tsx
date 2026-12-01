import { getSocket } from '@/app/lib/socket';
import { useEffect, useState } from 'react';

interface EventHandlers {
  eventName: string;
  eventHandler: (data: any) => void;
}

interface SocketHandlers {
  eventHandlers?: EventHandlers[];
}

let initialized = false;

export default function useSocket(
  roomid?: number,
  handlers: SocketHandlers = {}
) {
  const [, forceUpdate] = useState({});
  const socket = getSocket();

  useEffect(() => {
    if (!initialized && roomid) {
      initialized = true;

      socket.on('connect', () => {
        socket.emit('joinRoom', { roomid });
        console.log('Successfully joined room ' + roomid);
        forceUpdate({});
      });

      socket.on('disconnect', () => {
        console.log('Disconnected from server');
        forceUpdate({});
      });

      socket.on('message', (message: string) => {
        console.log('Server message:', message);
      });

      socket.on('error', (error: string) => {
        console.error('Server error:', error);
      });

      socket.connect();
    }

    handlers.eventHandlers?.forEach(({ eventName, eventHandler }) => {
      socket.on(eventName, eventHandler);
    });

    return () => {
      handlers.eventHandlers?.forEach(({ eventName, eventHandler }) => {
        socket.off(eventName, eventHandler);
      });
    };
  }, [roomid, handlers.eventHandlers, socket]);

  return {
    socket,
    isConnected: socket.connected,
  };
}
