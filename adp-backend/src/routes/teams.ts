import { Router } from 'express';
import { store } from '../store';

const router = Router();

router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid team id' });
  }

  const team = await store.getTeam(id);
  if (!team) return res.status(404).json({ error: 'Team not found' });
  res.json(team);
});

export default router;
