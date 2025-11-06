import express from 'express';
import { getGraphData } from '../controllers/graphController';

const router = express.Router();

router.post('/', getGraphData);

export default router;