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

describe('user flow to graph scraped data', () => {
    it('should successfully register the user and retrieve graph data for TSLA stock', async () => {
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
            .post('/graph')
            .send({ stockCode: 'TSLA', apiKey: apiKey })
            .expect(200);
    });
});