jest.mock('redis', () => {
    return {
        createClient: jest.fn(() => ({
            connect: jest.fn().mockResolvedValue(null),
            quit: jest.fn().mockResolvedValue(null),
            get: jest.fn().mockResolvedValue('mocked-value'),
            set: jest.fn().mockResolvedValue('OK'),
        })),
    };
});

import app from '../../src/app';
import request from 'supertest';

afterAll(async () => {
    const mockRedisClient = require('redis').createClient();
    await mockRedisClient.quit();
});

describe('scraping news', () => {
    it('should handle null stock codes', async () => {
        await request(app)
            .get('/fetch/news')
            .set('api-key', '06df4a9dc8db62816bff8269e52aef2487782b0b8aa5c391581f1642b481c572')
            .query({ stockCode: null })
            .expect(404);
    });

    it('should handle invalid api keys', async () => {
        await request(app)
            .get('/fetch/news')
            .set('api-key', 'unknown')
            .query({ stockCode: 'TSLA' })
            .expect(400);
    });

    it('should handle invalid stock codes', async () => {
        await request(app)
            .get('/fetch/news')
            .set('api-key', '06df4a9dc8db62816bff8269e52aef2487782b0b8aa5c391581f1642b481c572')
            .query({ stockCode: 'asdasdas' })
            .expect(404);
    });

    // 20 sec timeout is upper limit
    it('should successfully fetch news', async () => {
        await request(app)
            .get('/fetch/news')
            .set('api-key', '06df4a9dc8db62816bff8269e52aef2487782b0b8aa5c391581f1642b481c572')
            .query({ stockCode: 'TSLA' })
            .expect(200);
    }, 20000);
});