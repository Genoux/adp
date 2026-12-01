import { Request, Response, Router } from 'express';
import RoomTimerManager from '../services/RoomTimerManager';
import { store } from '../store';
import finishTurn from '../utils/actions/finishTurn';
import {
  resetDraft,
  setDonePhase,
  setDraftPhase,
  setPlanningPhase,
  setWaitingPhase,
} from '../utils/handlers/phaseHandler';

const router = Router();

const roomAction =
  (action: (roomId: number) => Promise<void>) =>
  async (req: Request, res: Response) => {
    const roomId = Number(req.query.roomID);
    if (!Number.isInteger(roomId)) {
      return res.status(400).send('roomID query parameter must be a number');
    }

    try {
      await action(roomId);
      res.sendStatus(200);
    } catch (error) {
      console.error(`Error handling ${req.baseUrl}:`, error);
      res.sendStatus(500);
    }
  };

router.post(
  '/waiting',
  roomAction(async (roomId) => {
    await resetDraft(roomId);
    await setWaitingPhase(roomId);
    await store.updateTeams({ roomId }, { ready: false });
  })
);

router.post(
  '/planning',
  roomAction(async (roomId) => {
    await store.updateTeams({ roomId }, { ready: true });
    await store.updateRoom(roomId, { ready: true });
    await setPlanningPhase(roomId);
  })
);

router.post(
  '/draft',
  roomAction(async (roomId) => {
    await resetDraft(roomId);
    await setDraftPhase(roomId);
  })
);

router.post(
  '/usertrigger',
  roomAction((roomId) => finishTurn(roomId, RoomTimerManager.getInstance()))
);

router.post('/done', roomAction(setDonePhase));

export default router;
