import { Request, Response, NextFunction } from 'express';
import { getGraphData } from '../../src/controllers/graphController';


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

describe('getGraphData Controller', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
	mockRequest = {
	  body: { stockCode: 'TSLA', apiKey: 'valid-api-key' },
	};
	mockResponse = {
	  status: jest.fn().mockReturnThis(),
	  json: jest.fn(),
	};
	mockNext = jest.fn();

	// Clear mocks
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

	// Call the controller
	await getGraphData(mockRequest as Request, mockResponse as Response, mockNext);

	// Verify the response
	expect(mockResponse.status).toHaveBeenCalledWith(200);
	expect(mockResponse.json).toHaveBeenCalledWith({
	  stockCode: 'TSLA',
	  volumeHistory: [{ date: '2025-03-01', volume: 1000000 }],
	  highLowHistory: [{ date: '2025-03-01', high: 300, low: 290 }],
	  closingPriceHistory: [{ date: '2025-03-01', close: 295 }],
	});

	// Verify Redis caching
	expect(redisClient.set).toHaveBeenCalledWith(
	  'graph:TSLA',
	  JSON.stringify({
		stockCode: 'TSLA',
		volumeHistory: [{ date: '2025-03-01', volume: 1000000 }],
		highLowHistory: [{ date: '2025-03-01', high: 300, low: 290 }],
		closingPriceHistory: [{ date: '2025-03-01', close: 295 }],
	  }),
	  { EX: 86400 }
	);
  });

  it('should return cached data if available', async () => {
	// Mock Redis to return cached data
	const cachedData = {
	  stockCode: 'TSLA',
	  volumeHistory: [{ date: '2025-03-01', volume: 1000000 }],
	  highLowHistory: [{ date: '2025-03-01', high: 300, low: 290 }],
	  closingPriceHistory: [{ date: '2025-03-01', close: 295 }],
	};
	(redisClient.get as jest.Mock).mockResolvedValue(JSON.stringify(cachedData));

	// Call the controller
	await getGraphData(mockRequest as Request, mockResponse as Response, mockNext);

	// Verify the response
	expect(mockResponse.status).toHaveBeenCalledWith(200);
	expect(mockResponse.json).toHaveBeenCalledWith(cachedData);

	// Ensure stockPriceExtractor was not called
	expect(stockPriceExtractor.extractStockPrice).not.toHaveBeenCalled();
  });

  it('should call next with an error if stockCode is missing', async () => {
	mockRequest.body = { apiKey: 'valid-api-key' }; // Missing stockCode

	await getGraphData(mockRequest as Request, mockResponse as Response, mockNext);

	expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
	expect(mockNext).toHaveBeenCalledWith(new Error('Missing field'));
  });
});