import { Socket } from 'socket.io';
import sleep from '../helpers/sleep';
import RoomTimerManager from '../services/RoomTimerManager';
import { store } from '../store';
import { Team } from '../types/models';
import finishTurn from '../utils/actions/finishTurn';
import { setPlanningPhase } from '../utils/handlers/phaseHandler';

type TeamPayload = { roomid: number; teamid: number };
type Ack = (result: { ok: boolean; error?: string }) => void;

const findTeamInRoom = async ({ roomid, teamid }: TeamPayload) => {
  if (!Number.isInteger(roomid) || !Number.isInteger(teamid)) return null;
  const team = await store.getTeam(teamid);
  return team?.room_id === roomid ? team : null;
};

const canAct = (team: Team | null): team is Team =>
  !!team && team.is_turn && team.can_select;

const handleUserEvents = (socket: Socket) => {
  const roomTimerManager = RoomTimerManager.getInstance();

  socket.on('STAGE_CHAMPION', async (payload: TeamPayload & { heroId: string }) => {
    try {
      const [team, room] = await Promise.all([
        findTeamInRoom(payload),
        store.getRoom(payload.roomid),
      ]);
      if (!canAct(team) || !room) return;
      if (room.status !== 'ban' && room.status !== 'select') return;

      const hero = room.heroes_pool.find(
        (candidate) => candidate.id === payload.heroId && !candidate.selected
      );
      if (!hero) return;

      const column = room.status === 'ban' ? 'heroes_ban' : 'heroes_selected';
      const slot = team[column].findIndex((candidate) => !candidate.selected);
      if (slot === -1) return;

      const heroes = team[column].map((candidate, index) =>
        index === slot ? { ...hero, selected: false } : candidate
      );
      await store.stageHero(team.id, column, heroes);
    } catch (error) {
      console.error('Error in STAGE_CHAMPION:', error);
    }
  });

  socket.on('SELECT_CHAMPION', async (payload: TeamPayload) => {
    try {
      const team = await findTeamInRoom(payload);
      if (!team || !(await store.claimTurn(team.id))) return;

      await finishTurn(payload.roomid, roomTimerManager);
    } catch (error) {
      console.error('Error in SELECT_CHAMPION:', error);
    }
  });

  socket.on('TEAM_READY', async (payload: TeamPayload, ack?: Ack) => {
    try {
      const team = await findTeamInRoom(payload);
      if (!team) {
        ack?.({ ok: false, error: 'Team not found' });
        return;
      }

      await store.updateTeams(
        { roomId: payload.roomid, id: team.id },
        { ready: true }
      );
      ack?.({ ok: true });

      const teams = await store.getTeams({ roomId: payload.roomid });
      if (!teams.every(({ ready }) => ready)) return;

      if (!(await store.markRoomReady(payload.roomid))) return;

      console.log(`Room ${payload.roomid} is ready!`);
      await sleep(1500);
      await setPlanningPhase(payload.roomid);
    } catch (error) {
      console.error('Error in TEAM_READY:', error);
      ack?.({ ok: false, error: 'Server error' });
    }
  });
};

export default handleUserEvents;
