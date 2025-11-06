import { HttpError } from '../middleware/errorHandler';
import { JSDOM } from 'jsdom';

async function getActive() {
    const response = await fetch('https://finance.yahoo.com/research-hub/screener/most_actives');
    if (!response.ok) throw new HttpError('failed to fetch', response.status);

    const dom = new JSDOM(await response.text());
    const rows = dom.window.document.querySelectorAll('tbody tr:has(span.symbol)');

    return Array.from(rows)
        .slice(0, 10)
        .map(row => row.querySelector('div[title]')?.textContent?.trim())
        .filter(Boolean) as string[];
}

export async function fetchActive() {
    return await getActive();
}