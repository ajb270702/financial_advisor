import express from 'express';
import { fetchActives, fetchComments, fetchDividends, fetchInfos, fetchNews, fetchStockInfos, fetchSummaries } from '../controllers/fetchController';

const router = express.Router();

router.get('/news', fetchNews);
router.get('/comments', fetchComments);
router.get('/info', fetchInfos);
router.get('/dividends', fetchDividends);
router.get('/summaries', fetchSummaries);
router.get('/stockInfo', fetchStockInfos);
router.get('/active', fetchActives);

export default router;
