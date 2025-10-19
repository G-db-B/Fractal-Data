import { Router } from 'express';
import uploadsRouter from './uploads';
import datasetsRouter from './datasets';

const router = Router();

router.use('/uploads', uploadsRouter);
router.use('/datasets', datasetsRouter);

export default router;
