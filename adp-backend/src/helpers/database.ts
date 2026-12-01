import { store, transaction } from '../store';
import { Room, Team } from '../types/models';

export const getRoomData = async (roomID: number): Promise<Room> => {
  const room = await store.getRoom(roomID);
  if (!room) {
    throw new Error(`Room ${roomID} not found`);
  }
  return room;
};

export const getTeamData = async (roomID: number): Promise<Team> => {
  const [team] = await store.getTeams({ roomId: roomID, isTurn: true });
  if (!team) {
    throw new Error(`No team with turn found for room ${roomID}`);
  }
  return team;
};

export const updateDatabase = (room: Room, team: Team): Promise<void> =>
  transaction(async (tx) => {
    await tx.updateRoom(room.id, { heroes_pool: room.heroes_pool });
    await tx.updateTeams(
      { roomId: room.id, id: team.id },
      {
        heroes_ban: team.heroes_ban,
        heroes_selected: team.heroes_selected,
      }
    );
  });
