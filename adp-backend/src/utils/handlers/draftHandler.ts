import {
  executeTurnUpdateTransaction,
  TurnUpdateTransaction,
} from '../../helpers/transactionWrapper';
import RoomTimerManager from '../../services/RoomTimerManager';
import { store } from '../../store';
import { Room, RoomStatus, TeamColor } from '../../types/models';
import { setDonePhase } from '../../utils/handlers/phaseHandler';

export const LAST_CYCLE = 16;

export const turnSequence: {
  phase: RoomStatus;
  teamColor: TeamColor;
  cycle: number;
}[] = [
  { phase: 'ban', teamColor: 'blue', cycle: 1 },
  { phase: 'ban', teamColor: 'red', cycle: 2 },
  { phase: 'ban', teamColor: 'blue', cycle: 3 },
  { phase: 'ban', teamColor: 'red', cycle: 4 },
  { phase: 'ban', teamColor: 'blue', cycle: 5 },
  { phase: 'ban', teamColor: 'red', cycle: 6 },
  { phase: 'select', teamColor: 'blue', cycle: 7 },
  { phase: 'select', teamColor: 'red', cycle: 8 },
  { phase: 'select', teamColor: 'red', cycle: 9 },
  { phase: 'select', teamColor: 'blue', cycle: 10 },
  { phase: 'select', teamColor: 'blue', cycle: 11 },
  { phase: 'select', teamColor: 'red', cycle: 12 },
  { phase: 'select', teamColor: 'red', cycle: 13 },
  { phase: 'select', teamColor: 'blue', cycle: 14 },
  { phase: 'select', teamColor: 'blue', cycle: 15 },
  { phase: 'select', teamColor: 'red', cycle: 16 },
];

export async function syncUserTurn(roomid: number) {
  try {
    await store.updateTeams(
      { roomId: roomid, isTurn: true },
      { can_select: true }
    );

    if (RoomTimerManager.getInstance().isLocked(roomid)) {
      console.log('Room is locked, unlocking...');
      RoomTimerManager.getInstance().unlockRoom(roomid);
    }
  } catch (error) {
    console.error('Error in syncTurn:', error);
  }
}

export async function updateTurn(room: Room) {
  if (room.cycle === LAST_CYCLE) {
    // Cycle 17 lets the UI show the final picks before switching to the done view.
    await store.updateRoom(room.id, { cycle: LAST_CYCLE + 1 });
    await setDonePhase(room.id);
    return;
  }

  const turn = turnSequence.find(({ cycle }) => cycle === room.cycle + 1);

  if (!turn) {
    console.error(`No turn found for cycle ${room.cycle + 1}`);
    return;
  }

  const transaction: TurnUpdateTransaction = {
    roomUpdate: {
      id: room.id,
      status: turn.phase,
      cycle: turn.cycle,
    },
    activeTeamUpdate: {
      roomId: room.id,
      color: turn.teamColor,
      is_turn: true,
      can_select: true,
    },
    inactiveTeamUpdate: {
      roomId: room.id,
      color: turn.teamColor === 'blue' ? 'red' : 'blue',
      is_turn: false,
    },
  };

  await executeTurnUpdateTransaction(transaction);
  console.log(`Turn updated for room ${room.id}, cycle ${turn.cycle}`);
}
