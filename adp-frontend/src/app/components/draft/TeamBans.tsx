import useTeams from '@/app/hooks/useTeams';
import useRoomStore from '@/app/stores/roomStore';
import { Hero, Team } from '@/app/types/models';
import { motion } from 'framer-motion';
import React from 'react';
import { HeroSlot } from './components/HeroSlot';
import { useSelectionAnimation } from './useSelectionAnimation';

const TeamBans: React.FC<{ team: Team }> = ({ team }) => {
  const { room } = useRoomStore();
  const { currentTeam } = useTeams();
  const { isCurrentSlot } = useSelectionAnimation(room, team, 'ban');

  const opacity =
    currentTeam?.is_turn ||
    currentTeam === undefined ||
    (room?.cycle ?? 0) >= 17
      ? 1
      : 0.8;

  if (!room || !team) return null;

  return (
    <motion.div
      className="relative flex h-full w-full gap-2"
      animate={{ opacity }}
    >
      {(team.heroes_ban as Hero[]).map((hero, index) => {
        return (
          <div key={index} className="relative w-full overflow-hidden">
            <HeroSlot
              key={index}
              hero={hero}
              isCurrentSlot={isCurrentSlot(hero, index)}
              type="ban"
            />
          </div>
        );
      })}
    </motion.div>
  );
};

export default TeamBans;
