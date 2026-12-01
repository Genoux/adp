import { getRoomData, getTeamData } from '../../helpers/database';
import RoomTimerManager from '../../services/RoomTimerManager';
import { store } from '../../store';
import { selectChampion } from '../../utils/actions/selectChampion';
import { updateTurn } from '../../utils/handlers/draftHandler';

const finishTurn = async (
  roomID: number,
  roomTimerManager: RoomTimerManager
) => {
  if (!roomTimerManager.tryLockRoom(roomID)) {
    console.log('Room is locked or being processed, skipping turn finish');
    return;
  }

  // Must happen before the first await: a countdown reaching zero during the
  // await would schedule an auto-pick that lands on the next team's turn.
  roomTimerManager.stopTimer(roomID);
  roomTimerManager.cancelTargetAchieved(roomID);

  try {
    await store.updateTeams({ roomId: roomID }, { can_select: false });

    const room = await getRoomData(roomID);
    const team = await getTeamData(roomID);

    const championSelected = await selectChampion(room, team);
    if (championSelected) {
      await updateTurn(room);
    }
  } catch (error) {
    console.error('Error in finishTurn:', (error as Error).message);
  } finally {
    roomTimerManager.unlockRoom(roomID);
  }
};

export default finishTurn;
