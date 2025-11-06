import { Request, Response, NextFunction } from 'express';
import { redisClient } from '../app';
import { performSentimentAnalysis } from '../utils/sentimentHelper';
import { validateUser } from '../utils/authHelper';
import { HttpError } from '../middleware/errorHandler';

interface AnalysisRequestBody {
    stockCode: string;
    apiKey: string;
}

interface AnalysisResponse {
    stockCode: string;
    summary: string;
}

export const performAnalysis: (
    req: Request,
    res: Response,
    next: NextFunction
) => Promise<void> = async (req: Request, res: Response, next: NextFunction) => {
    const { stockCode, apiKey } = req.body as AnalysisRequestBody;

    try {
        if (stockCode == null || apiKey == null) {
            throw new HttpError('Missing field', 400);
        }
        await validateUser(apiKey);

        const stockSymbol = stockCode.toUpperCase();
        // Check Redis cache
        const cacheKey = `${stockSymbol}`;
        const cachedResult = await redisClient.get(cacheKey);
        if (cachedResult) {
            res.status(200).json(JSON.parse(cachedResult));
            return;
        }

        // Perform sentiment analysis
        const result: AnalysisResponse = await performSentimentAnalysis(stockCode);

        // Cache the result in Redis for 2 minutes (120 seconds)
        await redisClient.set(cacheKey, JSON.stringify(result), { EX: 86400 });
        res.status(200).json(result);
        return;
    } catch (err: any) {
        next(err);
    }
};