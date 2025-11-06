import { extractStockPrice } from '../../src/utils/stockPriceExtractor';

describe('extractStockPrice', () => {
  it('should return a StockPriceData object with the correct structure for TSLA', async () => {
	// Call the function with stockCode 'TSLA'
	const result = await extractStockPrice('TSLA');

	// Verify the structure of the result (StockPriceData interface)
	expect(result).toHaveProperty('symbol', 'TSLA');
	expect(result).toHaveProperty('volumeHistory');
	expect(result).toHaveProperty('highLowHistory');
	expect(result).toHaveProperty('closingPriceHistory');

	// Verify that each history array contains objects with the correct shape
	expect(Array.isArray(result.volumeHistory)).toBe(true);
	expect(result.volumeHistory.length).toBeGreaterThan(0); // Ensure we got some data
	result.volumeHistory.forEach((entry: any) => {
	  expect(entry).toHaveProperty('date');
	  expect(typeof entry.date).toBe('string');
	  expect(entry).toHaveProperty('volume');
	  expect(typeof entry.volume === 'number' || entry.volume == 0).toBe(true);
	});

	expect(Array.isArray(result.highLowHistory)).toBe(true);
	expect(result.highLowHistory.length).toBeGreaterThan(0);
	result.highLowHistory.forEach((entry: any) => {
	  expect(entry).toHaveProperty('date');
	  expect(typeof entry.date).toBe('string');
	  expect(entry).toHaveProperty('high');
	  expect(typeof entry.high === 'number' || entry.high == 0).toBe(true);
	  expect(entry).toHaveProperty('low');
	  expect(typeof entry.low === 'number' || entry.low == 0).toBe(true);
	});

	expect(Array.isArray(result.closingPriceHistory)).toBe(true);
	expect(result.closingPriceHistory.length).toBeGreaterThan(0);
	result.closingPriceHistory.forEach((entry: any) => {
	  expect(entry).toHaveProperty('date');
	  expect(typeof entry.date).toBe('string');
	  expect(entry).toHaveProperty('close');
	  expect(typeof entry.close === 'number' || entry.close == 0).toBe(true);
	});
  }, 10000);

  it('should throw an error for an invalid stock code', async () => {
	await expect(extractStockPrice('12345')).rejects.toThrow(
	  'Failed to extract stock price for 12345'
	);
  }, 10000);
});