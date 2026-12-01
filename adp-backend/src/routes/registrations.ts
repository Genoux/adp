import { Router } from 'express';
import { store } from '../store';

const router = Router();

router.get('/', async (_req, res) => {
  res.json(await store.getRegistrations());
});

export default router;
