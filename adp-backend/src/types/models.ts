export type Hero = {
  id: string | null;
  name: string | null;
  selected: boolean;
};

export type RoomStatus = 'waiting' | 'planning' | 'ban' | 'select' | 'done';

export type TeamColor = 'blue' | 'red';

export type Room = {
  id: number;
  created_at: string;
  status: RoomStatus;
  cycle: number;
  ready: boolean;
  heroes_pool: Hero[];
  blue_team_id: number | null;
  red_team_id: number | null;
};

export type Team = {
  id: number;
  room_id: number;
  name: string;
  color: TeamColor;
  is_turn: boolean;
  can_select: boolean;
  ready: boolean;
  heroes_ban: Hero[];
  heroes_selected: Hero[];
};

export type Registration = {
  id: number;
  created_at: string;
  name: string;
  email: string;
  players: unknown;
  coaches: unknown;
  substitutes: unknown;
};
