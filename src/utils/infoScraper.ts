import { HttpError } from '../middleware/errorHandler';
import { JSDOM } from 'jsdom';

const YAHOO_URL = 'https://finance.yahoo.com/quote/';

async function getInfo(articles: string[]): Promise<Object> {
    return await Promise.all(articles.map(async (url) => {
        let response;
        try {
            response = await fetch(url);
        } catch (e) {
            throw new HttpError('invalid link', 404);
        }

        const dom = new JSDOM(await response.text());
        const document = dom.window.document;

        const title = document.querySelector('div.cover-title')?.textContent;

        const content = [
            ...(document.querySelector('div.body div.atoms-wrapper')?.querySelectorAll('p') || []),
            ...(document.querySelector('div.body div.read-more-wrapper')?.querySelectorAll('p') || [])
        ].map(p => p.textContent).join('\n');

        return {
            title: title,
            url: url,
            content: content
        };
    }));
}

export async function scrapeInfo(stockCode: string) {
    const response: Response = await fetch(`${YAHOO_URL}${stockCode}`);
    if (!response.ok) throw new HttpError('stock not found', 404);

    const dom = new JSDOM(await response.text());
    const document = dom.window.document;

    const news = document.querySelector('section.stream-items.small.layoutCol2.autoCol.yf-1x0cgbi');
    if (news) {
        const links = news.querySelectorAll('a[href]');
        const refs: Array<string> = [...new Set(Array.from(links).map((l: any) => l.getAttribute('href') || ''))].filter((link) => !link.includes('premium'));
        
        return await getInfo(refs);
    }
    return [];
}

export async function fetchInfo(stockCode: string) {
    return await scrapeInfo(stockCode);
}