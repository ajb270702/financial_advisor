jest.mock('redis', () => {
    const mockClient = {
        connect: jest.fn().mockImplementation(() => Promise.resolve()),
        disconnect: jest.fn().mockResolvedValue(undefined),
        get: jest.fn().mockImplementation((key) => 
            Promise.resolve(JSON.stringify({ [key]: 'mocked-value' }))
        ),
        set: jest.fn().mockResolvedValue('OK'),
        on: jest.fn(),
        isReady: true,
        quit: jest.fn().mockResolvedValue(undefined),
        options: { // Add this to match your actual client config
            username: 'default',
            socket: {
                host: 'mock-redis-host',
                port: 12345,
                tls: {
                    rejectUnauthorized: false,
                    minVersion: 'TLSv1.2'
                }
            }
        }
    };
  
    return {
        createClient: jest.fn().mockImplementation(() => {
            setTimeout(() => mockClient.on('ready', () => {}), 10);
            return mockClient;
        })
    };
});

jest.mock('@aws-sdk/lib-dynamodb', () => {
    const actual = jest.requireActual('@aws-sdk/lib-dynamodb');
    return {
        ...actual,
        DynamoDBDocumentClient: {
            ...actual.DynamoDBDocumentClient,
            from: jest.fn((client) => ({
                send: jest.fn().mockImplementation((command) => {
                    if (command.constructor.name == 'PutCommand') {
                        return Promise.resolve({});
                    }
                    if (command.constructor.name === 'GetCommand') {
                        return Promise.resolve({
                            Item: { 
                                UserID: 'api-key',
                                email: 'mock@example.com',
                                firstName: 'Mock',
                                lastName: 'Mocker'
                            },
                        });
                    }
                    return Promise.resolve({});
                }),
            })),
        },
    };
});

import app from '../../src/app';
import request from 'supertest';

beforeEach(() => {
    jest.clearAllMocks();
});

afterAll(() => {
    jest.restoreAllMocks();
});

describe('user flow to retrieve sentiment analysis', () => {
    it('should successfully register the user and retrieve sentiment analysis for TSLA stock', async () => {
        const user = await request(app)
            .post('/user/register')
            .send({
                email: 'marcus@email.com',
                firstName: 'Marcus',
                lastName: 'Ky'
            })
            .expect(200);

        const apiKey = user.body.apiKey;
        
        await request(app)
            .post('/analysis')
            .send({ stockCode: 'TSLA', apiKey: apiKey })
            .expect(200);
    });

    it('should register the user, retrieve sentiment analysis for TSLA stock and cache it', async () => {
        const user = await request(app)
            .post('/user/register')
            .send({
                email: 'marcus@email.com',
                firstName: 'Marcus',
                lastName: 'Ky'
            })
            .expect(200);

        const apiKey = user.body.apiKey;
        
        const first = await request(app)
            .post('/analysis')
            .send({ stockCode: 'TSLA', apiKey: apiKey })
            .expect(200);

        const second = await request(app)
            .post('/analysis')
            .send({ stockCode: 'TSLA', apiKey: apiKey })
            .expect(200);
        
        // due to AI nature, an analysis of the same stock should be slightly different each time,
        // regardless if they share the same comments and news articles
        // so we test caching by checking if the first and second call to the analysis route
        // yields the exact same results
        expect(second.body.value).toBe(first.body.value);
    });
});