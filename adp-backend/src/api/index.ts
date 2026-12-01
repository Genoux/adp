import { Router } from 'express';
import phaseRoutes from '../routes/phases';
import registrationRoutes from '../routes/registrations';
import roomRoutes from '../routes/rooms';
import teamRoutes from '../routes/teams';

const router = Router();

router.use('/rooms', roomRoutes);
router.use('/teams', teamRoutes);
router.use('/registrations', registrationRoutes);

// Manual phase controls back the dev-only keyboard shortcuts in the frontend;
// exposing them publicly would let anyone skip phases in someone else's room.
if (process.env.NODE_ENV !== 'production') {
  router.use('/', phaseRoutes);
}

export default router;
