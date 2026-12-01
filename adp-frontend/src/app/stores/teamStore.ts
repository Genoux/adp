import { ApiError, getJson } from '@/app/lib/api';
import { getSocket } from '@/app/lib/socket';
import { Hero, Team } from '@/app/types/models';
import { create } from 'zustand';

type DraftColumn = 'heroes_ban' | 'heroes_selected';

interface TeamState {
  teams: Team[];
  currentTeamID: number | null;
  isLoading: boolean;
  error: Error | null;
  notFoundError: string | null;
  currentSelection: string | null;
  isSpectator: boolean;
  fetchTeams: (roomID: number) => Promise<void>;
  setCurrentTeamID: (teamID: number) => Promise<void>;
  setIsSpectator: (isSpectator: boolean) => void;
  stageChampion: (team: Team, column: DraftColumn, hero: Hero) => void;
  unsubscribe: () => void;
  setCurrentSelection: (heroID: string | null) => void;
}

const useTeamStore = create<TeamState>((set) => {
  let unsubscribe: (() => void) | null = null;

  const mergeTeam = (updated: Team) =>
    set((state) => ({
      teams: state.teams.map((team) =>
        team.id === updated.id ? { ...team, ...updated } : team
      ),
    }));

  const subscribeToTeams = (roomID: number) => {
    unsubscribe?.();
    const socket = getSocket();

    const handleTeamUpdate = (team: Team) => {
      if (team.room_id === roomID) mergeTeam(team);
    };
    // Updates broadcast while the socket was down are lost, so resync on every
    // (re)connect.
    const handleReconnect = () =>
      getJson<Team[]>(`/api/rooms/${roomID}/teams`)
        .then((teams) => set({ teams }))
        .catch((error) => console.error('Error resyncing teams:', error));

    socket.on('TEAM_UPDATE', handleTeamUpdate);
    socket.on('connect', handleReconnect);
    unsubscribe = () => {
      socket.off('TEAM_UPDATE', handleTeamUpdate);
      socket.off('connect', handleReconnect);
    };
  };

  return {
    teams: [],
    currentTeamID: null,
    isLoading: false,
    error: null,
    notFoundError: null,
    currentSelection: null,
    isSpectator: false,

    fetchTeams: async (roomID) => {
      set({ isLoading: true, error: null, notFoundError: null });
      try {
        const teams = await getJson<Team[]>(`/api/rooms/${roomID}/teams`);

        if (teams.length > 0) {
          subscribeToTeams(roomID);
          set({ teams, isLoading: false, notFoundError: null });
        } else {
          set({ isLoading: false, notFoundError: 'Room or teams not found' });
        }
      } catch (error) {
        set({
          error:
            error instanceof Error ? error : new Error('Error fetching teams'),
          isLoading: false,
        });
      }
    },

    setCurrentTeamID: async (teamID) => {
      set({ isLoading: true, error: null });
      try {
        const team = await getJson<Team>(`/api/teams/${teamID}`);
        set({ currentTeamID: team.id, isLoading: false });
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          set({ isLoading: false, notFoundError: 'Team not found' });
          return;
        }
        set({
          error:
            error instanceof Error
              ? error
              : new Error('Error finding team for this room'),
          isLoading: false,
        });
      }
    },

    setIsSpectator: (isSpectator) => set({ isSpectator }),

    stageChampion: (team, column, hero) => {
      const slot = team[column].findIndex((item) => !item.selected);
      if (slot === -1 || !hero.id) return;

      mergeTeam({
        ...team,
        [column]: team[column].map((item, index) =>
          index === slot ? { ...hero, selected: false } : item
        ),
      });
      getSocket().emit('STAGE_CHAMPION', {
        roomid: team.room_id,
        teamid: team.id,
        heroId: hero.id,
      });
    },

    unsubscribe: () => {
      unsubscribe?.();
      unsubscribe = null;
    },

    setCurrentSelection: (heroID: string | null) =>
      set({ currentSelection: heroID }),
  };
});

export default useTeamStore;
