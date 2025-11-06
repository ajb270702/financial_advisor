import { Request, Response, NextFunction } from 'express';
import { performAnalysis } from '../../src/controllers/analysisController';

// Mock dependencies directly in the test file
jest.mock('../../src/app', () => ({
  	redisClient: {
		get: jest.fn(),
		set: jest.fn(),
		connect: jest.fn().mockResolvedValue(undefined),
  	},
}));

jest.mock('../../src/utils/sentimentHelper', () => ({
  	performSentimentAnalysis: jest.fn(),
}));

jest.mock('../../src/utils/authHelper', () => ({
  	validateUser: jest.fn().mockResolvedValue(undefined),
}));

// Import mocked modules
import { redisClient } from '../../src/app';
import * as sentimentHelper from '../../src/utils/sentimentHelper';

describe('performAnalysis Controller', () => {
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

	it('should return an AnalysisResponse object', async () => {
		// Mock Redis to return null (no cache hit)
		(redisClient.get as jest.Mock).mockResolvedValue(null);

		// Mock sentimentHelper
		const mockAnalysisData = {
		stockCode: 'TSLA',
		summary: 'Overall sentiment analysis for TSLA:\nSummary of News Articles:\nPositive outlook due to new product launch.\nSummary of Public/Investor Sentiment:\nOptimistic about future growth.',
		};
		(sentimentHelper.performSentimentAnalysis as jest.Mock).mockResolvedValue(mockAnalysisData);

		// Call the controller
		await performAnalysis(mockRequest as Request, mockResponse as Response, mockNext);

		// Verify the response
		expect(mockResponse.status).toHaveBeenCalledWith(200);
		expect(mockResponse.json).toHaveBeenCalledWith(mockAnalysisData);

		// Verify Redis caching
		expect(redisClient.set).toHaveBeenCalledWith(
		'TSLA',
		JSON.stringify(mockAnalysisData),
		{ EX: 86400 }
		);
	});

	it('should return cached data if available', async () => {
		// Mock Redis to return cached data
		const cachedData = {
		stockCode: 'TSLA',
		summary: 'Overall sentiment analysis for TSLA:\nSummary of News Articles:\nPositive outlook due to new product launch.\nSummary of Public/Investor Sentiment:\nOptimistic about future growth.',
		};
		(redisClient.get as jest.Mock).mockResolvedValue(JSON.stringify(cachedData));

		// Call the controller
		await performAnalysis(mockRequest as Request, mockResponse as Response, mockNext);

		// Verify the response
		expect(mockResponse.status).toHaveBeenCalledWith(200);
		expect(mockResponse.json).toHaveBeenCalledWith(cachedData);

		// Ensure sentimentHelper was not called
		expect(sentimentHelper.performSentimentAnalysis).not.toHaveBeenCalled();
	});

	it('should call next with an error if stockCode is missing', async () => {
		mockRequest.body = { apiKey: 'valid-api-key' }; // Missing stockCode

		await performAnalysis(mockRequest as Request, mockResponse as Response, mockNext);

		expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
		expect(mockNext).toHaveBeenCalledWith(new Error('Missing field'));
	});
});