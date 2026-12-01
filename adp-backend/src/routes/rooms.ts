import { Router } from 'express';
import { emptyHeroes, getRandomChampions } from '../services/champions';
import { store } from '../store';

const HEROES_POOL_SIZE = 30;
const MAX_TEAM_NAME_LENGTH = 40;

const router = Router();

const parseTeamName = (value: unknown) =>
  typeof value === 'string' ? value.trim().slice(0, MAX_TEAM_NAME_LENGTH) : '';

const parseId = (value: string) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

router.post('/', async (req, res) => {
  const blueTeamName = parseTeamName(req.body?.blueTeamName);
  const redTeamName = parseTeamName(req.body?.redTeamName);

  if (!blueTeamName || !redTeamName) {
    return res.status(400).json({ error: 'Both team names are required' });
  }

  try {
    const heroesPool = await getRandomChampions(HEROES_POOL_SIZE);
    const result = await store.createRoom(
      { blue: blueTeamName, red: redTeamName },
      heroesPool,
      emptyHeroes(3),
      emptyHeroes(5)
    );
    res.status(201).json(result);
  } catch (error) {
    console.error('Error creating room:', error);
    res.status(500).json({ error: 'Could not create room' });
  }
});

router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid room id' });

  const room = await store.getRoom(id);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  res.json(room);
});

router.get('/:id/teams', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid room id' });

  res.json(await store.getTeams({ roomId: id }));
});

export default router;
