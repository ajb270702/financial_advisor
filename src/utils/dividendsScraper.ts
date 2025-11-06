import { HttpError } from '../middleware/errorHandler';
import { JSDOM } from 'jsdom';

export async function getTopTenDiv() {

    const response = await fetch('https://finance.yahoo.com/research-hub/screener/high_dividend_yield');
    if (!response.ok) throw new HttpError('failed to fetch', response.status);

    const dom = new JSDOM(await response.text());
    const rows = dom.window.document.querySelectorAll('tbody tr:has(span.symbol)');

    return Array.from(rows)
        .slice(0, 10)
        .map(row => row.querySelector('span.symbol')?.textContent?.trim())
        .filter(Boolean) as string[];

}

export async function fetchDividend() {
    const topTen = await getTopTenDiv();
    const dividendPromises = topTen.map(stock => fetchStockDividend(stock));
    return (await Promise.allSettled(dividendPromises))
        .filter(result => result.status === 'fulfilled')
        .map(result => (result as PromiseFulfilledResult<any>).value)
        .filter(Boolean);
}

async function fetchStockDividend(stock: string) {
    try {
        const response = await fetch(`https://finance.yahoo.com/quote/${stock}/`);
        if (!response.ok) return null;

        const dom = new JSDOM(await response.text());
        const value = dom.window.document
            .querySelector('span[title="Forward Dividend & Yield"]')
            ?.parentElement
            ?.querySelector('span.value')
            ?.textContent;

        return value ? { stockCode: stock, dividendRate: value } : null;
    } catch (error) {
        return null;
    }
}