import { Request, Response, NextFunction } from 'express';
import { fetchArticle } from '../utils/newsScraper';
import { fetchComment } from '../utils/commentsScraper';
import { HttpError } from '../middleware/errorHandler';
import { validateUser } from '../utils/authHelper';
import { fetchInfo } from '../utils/infoScraper';
import { fetchDividend } from '../utils/dividendsScraper';
import { fetchSummary } from '../utils/summaryScraper';
import { fetchStockInfo } from '../utils/stockInfoScraper';
import { fetchActive } from '../utils/activeScraper';

export const fetchNews = async (req: Request, res: Response, next: NextFunction) => {
    const stockCode = req.query.stockCode as string;
    const apiKey = req.headers['api-key'] as string;

    try {
        if (stockCode == null) {
            throw new HttpError('Missing field', 400);
        }
        await validateUser(apiKey);
        const news = await fetchArticle(stockCode);
        res.status(200).json({ news: news });
    } catch (err) {
        next(err);
    }
};

export const fetchComments = async (req: Request, res: Response, next: NextFunction) => {
    const stockCode = req.query.stockCode as string;
    const apiKey = req.headers['api-key'] as string;

    try {
        if (stockCode == null) {
            throw new HttpError('Missing field', 400);
        }
        await validateUser(apiKey);
        const comments = await fetchComment(stockCode);
        res.status(200).json({ comments: comments });
    } catch (err) {
        next(err);
    }
};

export const fetchInfos = async (req: Request, res: Response, next: NextFunction) => {
    const stockCode = req.query.stockCode as string;
    const apiKey = req.headers['api-key'] as string;

    try {
        if (stockCode == null) {
            throw new HttpError('Missing field', 400);
        }
        await validateUser(apiKey);
        const info = await fetchInfo(stockCode);
        res.status(200).json({ info: info });
    } catch (err) {
        next(err);
    }
};

export const fetchSummaries = async (req: Request, res: Response, next: NextFunction) => {
    const apiKey = req.headers['api-key'] as string;

    try {
        await validateUser(apiKey);
        const summaries = await fetchSummary();
        res.status(200).json({ summaries: summaries });
    } catch (err) {
        next(err);
    }
};

export const fetchDividends = async (req: Request, res: Response, next: NextFunction) => {
    const apiKey = req.headers['api-key'] as string;

    try {
        await validateUser(apiKey);
        const dividends = await fetchDividend();
        res.status(200).json({ dividends: dividends });
    } catch (err) {
        next(err);
    }
};

export const fetchStockInfos = async (req: Request, res: Response, next: NextFunction) => {
    const stockCode = req.query.stockCode as string;
    const apiKey = req.headers['api-key'] as string;

    try {
        if (stockCode == null) {
            throw new HttpError('Missing field', 400);
        }
        await validateUser(apiKey);
        const stockInfo = await fetchStockInfo(stockCode);
        res.status(200).json({ stockInfo: stockInfo });
    } catch (err) {
        next(err);
    }
};

export const fetchActives = async (req: Request, res: Response, next: NextFunction) => {
    const apiKey = req.headers['api-key'] as string;

    try {
        await validateUser(apiKey);
        const active = await fetchActive();
        res.status(200).json({ active: active });
    } catch (err) {
        next(err);
    }
};