import { JSDOM } from 'jsdom';
import { HttpError } from '../middleware/errorHandler';

const YAHOO_URL = 'https://finance.yahoo.com/quote/';

// Helper function to extract text from news articles
export async function getTexts(articles: string[]): Promise<string[]> {
    const results = await Promise.all(articles.map(async (url) => {
        let response;
        try {
            response = await fetch(url);
        } catch (e) {
            throw new HttpError('invalid link', 404);
        }

        const dom = new JSDOM(await response.text());
        const document = dom.window.document;

        const content = [
            ...(document.querySelector('div.body div.atoms-wrapper')?.querySelectorAll('p') || []),
            ...(document.querySelector('div.body div.read-more-wrapper')?.querySelectorAll('p') || [])
        ].map(p => p.textContent).join('\n');

        return content;
    }));
    return results.filter(text => text.length > 0);
}

// Function to scrape news article links
export async function scrapeNews(stockCode: string): Promise<string[]> {
    const response = await fetch(`${YAHOO_URL}${stockCode}`);
    if (!response.ok) throw new HttpError('stock not found', 404);

    const dom = new JSDOM(await response.text());
    const document = dom.window.document;

    const news = document.querySelector('section.stream-items.small.layoutCol2.autoCol.yf-1x0cgbi');
    if (news) {
        const links = news.querySelectorAll('a[href]');
        const refs: Array<string> = [...new Set(Array.from(links).map((l: any) => l.getAttribute('href') || ''))].filter((link) => !link.includes('premium'));
        return await getTexts(refs);
    }
    return [];
}

export const fetchArticle = async (stockCode: string) => {
    return await scrapeNews(stockCode);
};
