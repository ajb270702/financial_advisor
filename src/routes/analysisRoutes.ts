import express from 'express';
import { performAnalysis } from '../controllers/analysisController';

const router = express.Router();

router.post('/', performAnalysis);

export default router;