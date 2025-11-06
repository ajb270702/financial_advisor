import { HttpError } from '../middleware/errorHandler';
import { JSDOM } from 'jsdom';
import yahooFinance from 'yahoo-finance2';

const YAHOO_URL = 'https://finance.yahoo.com/quote/';

export async function scrapeStockInfo(stockCode: string) {
    const result = await yahooFinance.quote(stockCode);
    return {
        prevClose: result.regularMarketPreviousClose || '-',
        dayRange: result.regularMarketDayRange || '-',
        marketCap: result.marketCap || '-',
        earnDate: result.earningsTimestamp || '-',
        open: result.regularMarketOpen || '-',
        weekRange: result.fiftyTwoWeekRange || '-',
        beta: result.beta || '-',
        trailingDiv: result.trailingAnnualDividendYield || '-',
        bid: result.bid || '-',
        volume: result.regularMarketVolume || '-',
        peRatio: result.forwardPE || '-',
        divDate: result.dividendDate || '-',
        ask: result.ask || '-',
        avgVolume: result.averageDailyVolume10Day || '-',
        eps: result.epsTrailingTwelveMonths || '-',
        marketOpen: result.regularMarketOpen  || '-'
    };
}

export async function fetchStockInfo(stockCode: string) {
    return await scrapeStockInfo(stockCode);
}