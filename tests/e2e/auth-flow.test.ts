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

const mockDb = new Map<string, Record<string, any>>();
class MockConditionalCheckFailed extends Error {
    name = 'ConditionalCheckFailedException';
    constructor() {
      super('The conditional request failed');
    }
}
jest.mock('@aws-sdk/lib-dynamodb', () => {
    const actual = jest.requireActual('@aws-sdk/lib-dynamodb');
    return {
        ...actual,
        DynamoDBDocumentClient: {
            ...actual.DynamoDBDocumentClient,
            from: jest.fn((client) => ({
                send: jest.fn().mockImplementation((command) => {
                    if (command.constructor.name === 'PutCommand') {
                        const { TableName, Item, ConditionExpression } = command.input;
                        if (!mockDb.has(TableName)) mockDb.set(TableName, {});

                        if (ConditionExpression && ConditionExpression.includes('attribute_not_exists')) {
                            const existingItem = mockDb.get(TableName)?.[Item.id];
                            if (existingItem) {
                                throw new MockConditionalCheckFailed();
                            }
                        }
                        
                        // Store the item
                        mockDb.get(TableName)![Item.id] = Item;
                        return { Attributes: Item };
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

describe('user flow for authorisation', () => {
    it('should successfully register the user', async () => {
        await request(app)
            .post('/user/register')
            .send({
                email: 'marcus@email.com',
                firstName: 'Marcus',
                lastName: 'Ky'
            })
            .expect(200);
    });

    it('should handle an already existing user', async () => {
        await request(app)
            .post('/user/register')
            .send({
                email: 'abc@email.com',
                firstName: 'Marcus',
                lastName: 'Ky'
            });

        const res = await request(app)
            .post('/user/register')
            .send({
                email: 'abc@email.com',
                firstName: 'Marcus',
                lastName: 'Ky'
            })
            .expect(200)
        expect(res.body.error).toBe('User already exists');
    });
});