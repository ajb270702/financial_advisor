import request from 'supertest';
import express from 'express';
import analysisRoutes from '../../src/routes/analysisRoutes';

// Mock dependencies directly in the test file
jest.mock('../../src/app', () => ({
  redisClient: {
	get: jest.fn(),
	set: jest.fn(),
	connect: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock('openai', () => {
  return jest.fn(() => ({
	chat: {
	  completions: {
		create: jest.fn(),
	  },
	},
  }));
});

jest.mock('../../src/utils/newsScraper', () => ({
  fetchArticle: jest.fn(),
}));

jest.mock('../../src/utils/commentsScraper', () => ({
  fetchComment: jest.fn(),
}));

jest.mock('../../src/utils/authHelper', () => ({
  validateUser: jest.fn().mockResolvedValue(undefined),
}));

// Import mocked modules
import { redisClient } from '../../src/app';
import OpenAI from 'openai';
import * as newsScraper from '../../src/utils/newsScraper';
import * as commentsScraper from '../../src/utils/commentsScraper';

const app = express();
app.use(express.json());
app.use('/analysis', analysisRoutes);

describe('POST /analysis', () => {
  beforeEach(() => {
	jest.clearAllMocks();

	// Mock environment variables
	process.env.OPENAI_API_KEY = 'mock-openai-key';
  });

  it('should return an AnalysisResponse object', async () => {
	// Mock Redis to return null (no cache hit)
	(redisClient.get as jest.Mock).mockResolvedValue(null);

	// Mock newsScraper and commentsScraper
	(newsScraper.fetchArticle as jest.Mock).mockResolvedValue(['Positive article about TSLA']);
	(commentsScraper.fetchComment as jest.Mock).mockResolvedValue(['Optimistic comment']);

	// Mock OpenAI response
	const mockOpenAIResponse = {
	  choices: [
		{
		  message: {
			content:
			  'Summary of News Articles:\nPositive outlook due to new product launch.\nSummary of Public/Investor Sentiment:\nOptimistic about future growth.',
		  },
		},
	  ],
	};
	(OpenAI as unknown as jest.Mock).mockImplementation(() => ({
	  chat: {
		completions: {
		  create: jest.fn().mockResolvedValue(mockOpenAIResponse),
		},
	  },
	}));

	const response = await request(app)
	  .post('/analysis')
	  .send({ stockCode: 'TSLA', apiKey: 'valid-api-key' })
	  .expect(200);

	expect(response.body).toEqual({
	  stockCode: 'TSLA',
	  summary:
		'Overall sentiment analysis for TSLA:\nSummary of News Articles:\nPositive outlook due to new product launch.\nSummary of Public/Investor Sentiment:\nOptimistic about future growth.',
	});
  });

  it('should return 400 if stockCode is missing', async () => {
	const response = await request(app)
	  .post('/analysis')
	  .send({stockCode: null, apiKey: 'valid-api-key' })
	  .expect(400);
  });
});