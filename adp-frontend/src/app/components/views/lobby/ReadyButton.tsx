import AnimatedDot from '@/app/components/common/AnimatedDot';
import LoadingCircle from '@/app/components/common/LoadingCircle';
import { Button } from '@/app/components/ui/button';
import { useToast } from '@/app/components/ui/use-toast';
import useSocket from '@/app/hooks/useSocket';
import defaultTransition from '@/app/lib/animationConfig';
import { Team } from '@/app/types/models';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import React, { useCallback, useState } from 'react';

const READY_ACK_TIMEOUT_MS = 10_000;

type ReadyButtonProps = {
  currentTeam: Team;
  otherTeam: Team;
};

const ReadyButton: React.FC<ReadyButtonProps> = ({
  currentTeam,
  otherTeam,
}) => {
  const [clicked, setClicked] = useState<boolean>(currentTeam.ready);
  const { socket } = useSocket();
  const { toast } = useToast();

  const handleReadyClick = useCallback(() => {
    setClicked(true);

    socket
      .timeout(READY_ACK_TIMEOUT_MS)
      .emit(
        'TEAM_READY',
        { roomid: currentTeam.room_id, teamid: currentTeam.id },
        (timeoutError: Error | null, result?: { ok: boolean }) => {
          if (!timeoutError && result?.ok) return;
          toast({
            title: 'Erreur (code: 500)',
            description:
              'Une erreur est survenue lors de la confirmation, veuillez réessayer plus tard ou contacter un administrateur',
            variant: 'destructive',
          });
          setClicked(false);
        }
      );
  }, [currentTeam, socket, toast]);

  if (currentTeam.ready && !otherTeam.ready) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={defaultTransition}
        className={clsx('flex gap-1 text-base justify-center h-full')}
      >
        {"En attente de l'autre équipe"}
        <AnimatedDot />
      </motion.div>
    );
  }

  if (clicked) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={defaultTransition}
        className="flex w-full items-center justify-center"
      >
        <LoadingCircle size="h-3 w-3" />
      </motion.div>
    );
  }

  return (
    <Button
      size="lg"
      className="w-full"
      onClick={handleReadyClick}
      variant="default"
    >
      Confirmer prêt
    </Button>
  );
};

export default ReadyButton;
