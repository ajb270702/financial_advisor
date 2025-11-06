import { HttpError } from '../../src/middleware/errorHandler';
import { scrapeConvos } from '../../src/utils/commentsScraper';

describe('scraping conversations', () => {
    it('should handle an invalid stock code', async () => {
        const stockCode = 'asdasdas';
        try {
            await scrapeConvos(stockCode);
        } catch(error: any) {
            expect(error).toBeInstanceOf(HttpError);
            expect(error.message).toBe('stock not found');
            expect(error.status).toBe(404);
        }
    });
    
    it('should scrape the newest 250 comments of a stock', async () => {
        const stockCode = 'TSLA';
        const res = await scrapeConvos(stockCode);

        expect(res.length).toBeGreaterThan(0);
        expect(res.length).toBeLessThanOrEqual(250);
        res.forEach((comment) => {
            expect(comment).toBeDefined();
            expect(typeof comment).toBe('string');
        });
    });
});
