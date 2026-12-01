import useTeams from '@/app/hooks/useTeams';
import useRoomStore from '@/app/stores/roomStore';
import { Hero } from '@/app/types/models';
import { useMemo } from 'react';

const useCurrentHero = () => {
  const { turnTeam } = useTeams();
  const { room } = useRoomStore();

  return useMemo(() => {
    if (!turnTeam || !room) return null;

    const currentArray: Hero[] =
      room.status === 'ban'
        ? (turnTeam.heroes_ban as Hero[])
        : (turnTeam.heroes_selected as Hero[]);

    const currentHero = currentArray.find(
      (hero: Hero) => hero && !hero.selected
    );

    return currentHero || null;
  }, [turnTeam, room]);
};

export default useCurrentHero;
