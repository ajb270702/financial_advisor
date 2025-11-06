import { Request, Response, NextFunction } from 'express';
import { redisClient } from '../app'; // Import redisClient from app.ts
import { extractStockPrice } from '../utils/stockPriceExtractor';
import { StockPriceData } from '../utils/stockPriceExtractor';
import { HttpError } from '../middleware/errorHandler';
import { validateUser } from '../utils/authHelper';

interface GraphResponse {
    stockCode: string;
    volumeHistory: { date: string; volume: number }[];
    highLowHistory: { date: string; high: number; low: number }[];
    closingPriceHistory: { date: string; close: number }[];
}

export const getGraphData = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    const { stockCode, apiKey } = req.body;

    try {
        await validateUser(apiKey);
        if (!stockCode || !apiKey) {
            throw new HttpError('Missing field', 400);
        }

        const stockSymbol = stockCode.toUpperCase();
        
        // Check Redis cache
        const cacheKey = `graph:${stockSymbol}`;
        const cachedResult = await redisClient.get(cacheKey);
        if (cachedResult) {
            res.status(200).json(JSON.parse(cachedResult));
            return;
        }

        const stockData: StockPriceData = await extractStockPrice(stockSymbol);
        if (!stockData) throw new HttpError('stock not found', 404);

        const response: GraphResponse = {
            stockCode: stockData.symbol,
            volumeHistory: stockData.volumeHistory,
            highLowHistory: stockData.highLowHistory,
            closingPriceHistory: stockData.closingPriceHistory,
        };

        // Cache the result in Redis for 2 minutes (120 seconds)
        await redisClient.set(cacheKey, JSON.stringify(response), { EX: 86400 });

        res.status(200).json(response);
    } catch (err: any) {
        next(err);
    }
};