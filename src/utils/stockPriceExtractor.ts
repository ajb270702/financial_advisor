import yahooFinance from 'yahoo-finance2';

export interface StockPriceData {
    symbol: string;
    volumeHistory: { date: string; volume: number }[];
    highLowHistory: { date: string; high: number; low: number }[];
    closingPriceHistory: { date: string; close: number }[];
}

export async function extractStockPrice(stockCode: string): Promise<StockPriceData> {
    try {

        const endDate = new Date();
        const startDate = new Date();
        startDate.setMonth(startDate.getMonth() - 1);

        const result = await yahooFinance.chart(stockCode, {
            period1: startDate,
            period2: endDate,
            interval: '1d',
        });

        const quotes = result.quotes || [];
        const volumeHistory = quotes.map((quote) => ({
            date: quote.date.toISOString().split('T')[0],
            volume: quote.volume || 0,
        }));

        const highLowHistory = quotes.map((quote) => ({
            date: quote.date.toISOString().split('T')[0],
            high: quote.high || 0,
            low: quote.low || 0,
        }));

        const closingPriceHistory = quotes.map((quote) => ({
            date: quote.date.toISOString().split('T')[0],
            close: quote.close || 0,
        }));

        return {
            symbol: stockCode.toUpperCase(),
            volumeHistory,
            highLowHistory,
            closingPriceHistory,
        };
    } catch (error: any) {
        throw new Error(`Failed to extract stock price for ${stockCode}: ${error.message}`);
    }
}