import request from 'supertest';
import express from 'express';
import graphRoutes from '../../src/routes/graphRoutes';

// Mock dependencies directly in the test file
jest.mock('../../src/app', () => ({
  redisClient: {
	get: jest.fn(),
	set: jest.fn(),
	connect: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock('../../src/utils/stockPriceExtractor', () => ({
  extractStockPrice: jest.fn(),
}));

jest.mock('../../src/utils/authHelper', () => ({
  validateUser: jest.fn().mockResolvedValue(undefined),
}));

// Import mocked modules
import { redisClient } from '../../src/app';
import * as stockPriceExtractor from '../../src/utils/stockPriceExtractor';

const app = express();
app.use(express.json());
app.use('/graph', graphRoutes);

describe('POST /graph', () => {
  beforeEach(() => {
	jest.clearAllMocks();
  });

  it('should return a GraphResponse object with the correct structure', async () => {
	// Mock Redis to return null (no cache hit)
	(redisClient.get as jest.Mock).mockResolvedValue(null);

	// Mock stockPriceExtractor
	const mockStockData = {
	  symbol: 'TSLA',
	  volumeHistory: [{ date: '2025-03-01', volume: 1000000 }],
	  highLowHistory: [{ date: '2025-03-01', high: 300, low: 290 }],
	  closingPriceHistory: [{ date: '2025-03-01', close: 295 }],
	};
	(stockPriceExtractor.extractStockPrice as jest.Mock).mockResolvedValue(mockStockData);

	const response = await request(app)
	  .post('/graph')
	  .send({ stockCode: 'TSLA', apiKey: 'valid-api-key' })
	  .expect(200);

	expect(response.body).toEqual({
	  stockCode: 'TSLA',
	  volumeHistory: [{ date: '2025-03-01', volume: 1000000 }],
	  highLowHistory: [{ date: '2025-03-01', high: 300, low: 290 }],
	  closingPriceHistory: [{ date: '2025-03-01', close: 295 }],
	});
  });

  it('should return 400 if stockCode is missing', async () => {
	const response = await request(app)
	  .post('/graph')
	  .send({ stockCode: null, apiKey: 'validapi-key' })
	  .expect(400);
  });
});