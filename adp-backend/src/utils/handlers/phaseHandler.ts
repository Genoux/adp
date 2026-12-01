import sleep from '../../helpers/sleep';
import { executePhaseUpdateTransaction } from '../../helpers/transactionWrapper';
import { emptyHeroes } from '../../services/champions';
import RoomTimerManager from '../../services/RoomTimerManager';
import { store, transaction } from '../../store';

export const setWaitingPhase = async (roomId: number) => {
  await executePhaseUpdateTransaction(roomId, 'waiting', false);
  console.log(`Room ${roomId} set to waiting phase`);
};

export const setPlanningPhase = async (roomId: number) => {
  RoomTimerManager.getInstance().stopTimer(roomId);
  await executePhaseUpdateTransaction(roomId, 'planning', true);
  console.log(`Room ${roomId} set to planning phase`);
};

export const setDraftPhase = (roomId: number): Promise<void> => {
  RoomTimerManager.getInstance().stopLobbyTimer(roomId);

  return transaction(async (tx) => {
    await tx.updateTeams(
      { roomId, color: 'blue' },
      { is_turn: true, can_select: true }
    );
    await tx.updateTeams(
      { roomId, color: 'red' },
      { is_turn: false, can_select: false }
    );
    await tx.updateRoom(roomId, { status: 'ban', cycle: 1, ready: true });
  });
};

export const setDonePhase = async (roomId: number) => {
  RoomTimerManager.getInstance().stopTimer(roomId);

  await store.updateTeams(
    { roomId },
    { is_turn: false, can_select: false, ready: false }
  );

  await sleep(3000);

  await store.updateRoom(roomId, { status: 'done', ready: false });
};

export const resetDraft = (roomId: number): Promise<void> =>
  transaction(async (tx) => {
    const room = await tx.getRoom(roomId);
    if (!room) throw new Error(`Room ${roomId} not found`);

    await tx.updateRoom(roomId, {
      heroes_pool: room.heroes_pool.map((hero) => ({ ...hero, selected: false })),
    });
    await tx.updateTeams(
      { roomId },
      { heroes_selected: emptyHeroes(5), heroes_ban: emptyHeroes(3) }
    );
  });
