import { getJson } from '@/app/lib/api';
import { getSocket } from '@/app/lib/socket';
import { Room } from '@/app/types/models';
import { create } from 'zustand';

type RoomState = {
  room: Room | null;
  isLoading: boolean;
  error: Error | null;
  fetchRoom: (roomID: number) => Promise<void>;
  unsubscribe: () => void;
};

const useRoomStore = create<RoomState>((set) => {
  let unsubscribe: (() => void) | null = null;

  const subscribeToRoom = (roomID: number) => {
    unsubscribe?.();
    const socket = getSocket();

    const handleRoomUpdate = (room: Room) => {
      if (room.id === roomID) set({ room });
    };
    // Updates broadcast while the socket was down are lost, so resync on every
    // (re)connect.
    const handleReconnect = () =>
      getJson<Room>(`/api/rooms/${roomID}`)
        .then((room) => set({ room }))
        .catch((error) => console.error('Error resyncing room:', error));

    socket.on('ROOM_UPDATE', handleRoomUpdate);
    socket.on('connect', handleReconnect);
    unsubscribe = () => {
      socket.off('ROOM_UPDATE', handleRoomUpdate);
      socket.off('connect', handleReconnect);
    };
  };

  return {
    room: null,
    isLoading: false,
    error: null,
    fetchRoom: async (roomID: number) => {
      set({ isLoading: true, error: null });
      try {
        const room = await getJson<Room>(`/api/rooms/${roomID}`);
        set({ room });
        subscribeToRoom(roomID);
        set({ isLoading: false });
      } catch (error) {
        console.error('Error fetching room:', error);
        set({ error: error as Error, isLoading: false, room: null });
      }
    },
    unsubscribe: () => {
      unsubscribe?.();
      unsubscribe = null;
    },
  };
});

export default useRoomStore;
