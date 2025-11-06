import { HttpError } from '../../src/middleware/errorHandler';
import { getTexts, scrapeNews } from '../../src/utils/newsScraper';

describe('scraping text from articles', () => {
    it('should handle broken links', async () => {
        const articles = ['dfsfdsfsdfsdfsd'];
        try {
            await getTexts(articles);
        } catch(error: any) {
            expect(error).toBeInstanceOf(HttpError);
            expect(error.message).toBe('invalid link');
            expect(error.status).toBe(404);
        }
    });

    it('should scrape text from one news article', async () => {
        const articles = ['https://finance.yahoo.com/news/law-firms-hire-former-tesla-101504105.html'];
        const results = await getTexts(articles);

        expect(results.length).toEqual(1);
        expect(results[0]).toBeDefined();
    });

    it('should scrape all text from multiple news articles', async () => {
        const articles = [
            'https://finance.yahoo.com/news/buy-tesla-stock-april-2-010700870.html',
            'https://finance.yahoo.com/news/apple-stock-vs-tesla-stock-080200528.html',
            'https://finance.yahoo.com/news/nvidia-stock-keeps-heading-lower-193750629.html',
            'https://finance.yahoo.com/news/atlassian-team-stock-trades-down-172419104.html'
        ];
        const results = await getTexts(articles);

        expect(results.length).toEqual(4);
        expect(results[0]).toBeDefined();
        expect(results[1]).toBeDefined();
        expect(results[2]).toBeDefined();
        expect(results[3]).toBeDefined();
    }, 15000);

    it('should scrape only scrape the the first line from a redirected article', async () => {
        const articles = [
            'https://finance.yahoo.com/m/aca36705-26fa-3582-afad-5d7c56f1d207/these-stocks-are-moving-the.html',
            'https://finance.yahoo.com/m/7355f62d-ee4f-3c96-a76a-b34af700bf91/xpeng-deliveries-soar-in.html'
        ];
        const results = await getTexts(articles);

        expect(results.length).toEqual(2);
        expect(results[0]).toBeDefined();
        expect(results[1]).toBeDefined();
        expect(typeof results[0]).toBe('string');
        expect(typeof results[1]).toBe('string');
    });
});

describe('scraping links', () => {
    it('should handle invalid stock codes', async () => {
        const stockCode = 'sdasdas';
        try {
            await scrapeNews(stockCode);
        } catch (error: any) {
            expect(error).toBeInstanceOf(HttpError);
            expect(error.message).toBe('stock not found');
        }
    });

    // timeout of 15 secs. Any longer would indicate performance issues
    it('should successfully scrape links', async () => {
        const stockCode = 'TSLA';
        const res = await scrapeNews(stockCode);

        expect(res.length).toBeGreaterThan(0);
        res.forEach((link) => {
            expect(link).toBeDefined();
            expect(typeof link).toBe('string');
        });
    }, 15000);
});
