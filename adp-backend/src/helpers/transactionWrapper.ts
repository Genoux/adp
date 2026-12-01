import { transaction } from '../store';
import { RoomStatus, TeamColor } from '../types/models';

export interface TurnUpdateTransaction {
  roomUpdate: {
    id: number;
    status: RoomStatus;
    cycle: number;
  };
  activeTeamUpdate: {
    roomId: number;
    color: TeamColor;
    is_turn: boolean;
    can_select: boolean;
  };
  inactiveTeamUpdate: {
    roomId: number;
    color: TeamColor;
    is_turn: boolean;
  };
}

export const executeTurnUpdateTransaction = ({
  roomUpdate,
  activeTeamUpdate,
  inactiveTeamUpdate,
}: TurnUpdateTransaction): Promise<void> =>
  transaction(async (tx) => {
    await tx.updateTeams(
      { roomId: inactiveTeamUpdate.roomId, color: inactiveTeamUpdate.color },
      { is_turn: inactiveTeamUpdate.is_turn }
    );
    await tx.updateTeams(
      { roomId: activeTeamUpdate.roomId, color: activeTeamUpdate.color },
      {
        is_turn: activeTeamUpdate.is_turn,
        can_select: activeTeamUpdate.can_select,
      }
    );
    await tx.updateRoom(roomUpdate.id, {
      status: roomUpdate.status,
      cycle: roomUpdate.cycle,
    });
  });

export const executePhaseUpdateTransaction = (
  roomId: number,
  newPhase: RoomStatus,
  ready: boolean = true
): Promise<void> =>
  transaction(async (tx) => {
    await tx.updateTeams({ roomId }, { can_select: false });
    await tx.updateRoom(roomId, { status: newPhase, ready });
  });
