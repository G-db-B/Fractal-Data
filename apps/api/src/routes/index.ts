import { Router } from 'express';
import connectorsRouter from './connectors';
import policiesRouter from './policies';
import usersRouter from './users';

const router = Router();

router.use('/connectors', connectorsRouter);
router.use('/policies', policiesRouter);
router.use('/users', usersRouter);

export default router;
