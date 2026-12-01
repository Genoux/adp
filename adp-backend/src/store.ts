import { EventEmitter } from 'events';
import { PoolClient } from 'pg';
import pool from './db';
import { Hero, Registration, Room, Team, TeamColor } from './types/models';

type Queryable = Pick<PoolClient, 'query'>;

type RoomPatch = Partial<Omit<Room, 'id' | 'created_at'>>;
type TeamPatch = Partial<Omit<Team, 'id' | 'room_id'>>;

type TeamFilter = {
  roomId: number;
  id?: number;
  color?: TeamColor;
  isTurn?: boolean;
};

export type Change =
  | { type: 'roomCreated'; room: Room }
  | { type: 'roomUpdated'; room: Room; phaseChanged: boolean }
  | { type: 'roomDeleted'; roomId: number }
  | { type: 'teamUpdated'; team: Team };

export const changes = new EventEmitter();

const publish = (change: Change) => changes.emit('change', change);

const ROOM_COLUMNS = new Set([
  'status',
  'cycle',
  'ready',
  'heroes_pool',
  'blue_team_id',
  'red_team_id',
]);
const TEAM_COLUMNS = new Set([
  'name',
  'color',
  'is_turn',
  'can_select',
  'ready',
  'heroes_ban',
  'heroes_selected',
]);

// node-postgres serializes JS arrays as Postgres arrays, not JSON, so jsonb
// values have to be stringified explicitly.
const toParam = (value: unknown) =>
  value !== null && typeof value === 'object' ? JSON.stringify(value) : value;

const buildSet = (
  patch: Record<string, unknown>,
  allowed: Set<string>,
  offset: number
) => {
  const entries = Object.entries(patch).filter(
    ([key, value]) => allowed.has(key) && value !== undefined
  );
  if (entries.length === 0) throw new Error('Empty update');
  return {
    sql: entries.map(([key], i) => `${key} = $${i + offset}`).join(', '),
    values: entries.map(([, value]) => toParam(value)),
  };
};

const buildTeamWhere = (filter: TeamFilter, offset: number) => {
  const conditions: [string, unknown][] = [
    ['room_id', filter.roomId],
    ['id', filter.id],
    ['color', filter.color],
    ['is_turn', filter.isTurn],
  ];
  const active = conditions.filter(([, value]) => value !== undefined);
  return {
    sql: active.map(([column], i) => `${column} = $${i + offset}`).join(' and '),
    values: active.map(([, value]) => value),
  };
};

export class Store {
  constructor(
    private readonly db: Queryable,
    private readonly emit: (change: Change) => void
  ) {}

  async getRoom(roomId: number): Promise<Room | null> {
    const { rows } = await this.db.query<Room>(
      'select * from rooms where id = $1',
      [roomId]
    );
    return rows[0] ?? null;
  }

  async getAllRooms(): Promise<Room[]> {
    const { rows } = await this.db.query<Room>('select * from rooms');
    return rows;
  }

  async getTeam(teamId: number): Promise<Team | null> {
    const { rows } = await this.db.query<Team>(
      'select * from teams where id = $1',
      [teamId]
    );
    return rows[0] ?? null;
  }

  async getTeams(filter: TeamFilter): Promise<Team[]> {
    const where = buildTeamWhere(filter, 1);
    const { rows } = await this.db.query<Team>(
      `select * from teams where ${where.sql} order by id`,
      where.values
    );
    return rows;
  }

  async getRegistrations(): Promise<Registration[]> {
    const { rows } = await this.db.query<Registration>(
      'select * from registrations order by name'
    );
    return rows;
  }

  async updateRoom(roomId: number, patch: RoomPatch): Promise<Room | null> {
    const set = buildSet(patch, ROOM_COLUMNS, 2);
    const { rows } = await this.db.query<Room>(
      `update rooms set ${set.sql} where id = $1 returning *`,
      [roomId, ...set.values]
    );
    const room = rows[0];
    if (!room) return null;
    this.emit({
      type: 'roomUpdated',
      room,
      phaseChanged: 'status' in patch || 'cycle' in patch,
    });
    return room;
  }

  /** Returns null when the room was already ready, so only one caller wins. */
  async markRoomReady(roomId: number): Promise<Room | null> {
    const { rows } = await this.db.query<Room>(
      'update rooms set ready = true where id = $1 and ready = false returning *',
      [roomId]
    );
    const room = rows[0];
    if (!room) return null;
    this.emit({ type: 'roomUpdated', room, phaseChanged: false });
    return room;
  }

  async updateTeams(filter: TeamFilter, patch: TeamPatch): Promise<Team[]> {
    const set = buildSet(patch, TEAM_COLUMNS, 1);
    const where = buildTeamWhere(filter, set.values.length + 1);
    const { rows } = await this.db.query<Team>(
      `update teams set ${set.sql} where ${where.sql} returning *`,
      [...set.values, ...where.values]
    );
    rows.forEach((team) => this.emit({ type: 'teamUpdated', team }));
    return rows;
  }

  /** Returns null unless this call is the one that ends the team's turn. */
  async claimTurn(teamId: number): Promise<Team | null> {
    const { rows } = await this.db.query<Team>(
      `update teams set can_select = false
       where id = $1 and is_turn and can_select
       returning *`,
      [teamId]
    );
    const team = rows[0];
    if (!team) return null;
    this.emit({ type: 'teamUpdated', team });
    return team;
  }

  /**
   * Writes a staged (not yet confirmed) hero only while the team still holds
   * the turn, so a click racing a turn change is dropped instead of
   * overwriting the slot the server just locked in.
   */
  async stageHero(
    teamId: number,
    column: 'heroes_ban' | 'heroes_selected',
    heroes: Hero[]
  ): Promise<Team | null> {
    const { rows } = await this.db.query<Team>(
      `update teams set ${column} = $2
       where id = $1 and is_turn and can_select
       returning *`,
      [teamId, JSON.stringify(heroes)]
    );
    const team = rows[0];
    if (!team) return null;
    this.emit({ type: 'teamUpdated', team });
    return team;
  }

  async createRoom(
    teams: Record<TeamColor, string>,
    heroesPool: Hero[],
    emptyBans: Hero[],
    emptyPicks: Hero[]
  ): Promise<{ room: Room; blue: Team; red: Team }> {
    const {
      rows: [created],
    } = await this.db.query<Room>(
      `insert into rooms (status, heroes_pool) values ('waiting', $1) returning *`,
      [JSON.stringify(heroesPool)]
    );

    const insertTeam = async (color: TeamColor) => {
      const { rows } = await this.db.query<Team>(
        `insert into teams (room_id, name, color, is_turn, heroes_ban, heroes_selected)
         values ($1, $2, $3, $4, $5, $6) returning *`,
        [
          created.id,
          teams[color],
          color,
          color === 'blue',
          JSON.stringify(emptyBans),
          JSON.stringify(emptyPicks),
        ]
      );
      return rows[0];
    };

    const blue = await insertTeam('blue');
    const red = await insertTeam('red');

    const {
      rows: [room],
    } = await this.db.query<Room>(
      `update rooms set blue_team_id = $2, red_team_id = $3 where id = $1 returning *`,
      [created.id, blue.id, red.id]
    );

    this.emit({ type: 'roomCreated', room });
    return { room, blue, red };
  }

  async deleteRoomsCreatedBefore(cutoff: Date): Promise<number[]> {
    const { rows } = await this.db.query<{ id: number }>(
      'delete from rooms where created_at < $1 returning id',
      [cutoff.toISOString()]
    );
    rows.forEach(({ id }) => this.emit({ type: 'roomDeleted', roomId: id }));
    return rows.map(({ id }) => id);
  }
}

export const store = new Store(pool, publish);

/** Runs `work` atomically; change events are published only after commit. */
export async function transaction<T>(
  work: (tx: Store) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  const pending: Change[] = [];
  try {
    await client.query('begin');
    const result = await work(new Store(client, (c) => pending.push(c)));
    await client.query('commit');
    pending.forEach(publish);
    return result;
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}
