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
import AWSMock from 'aws-sdk-mock';

beforeAll(() => {
    AWSMock.mock('DynamoDB.DocumentClient', 'put', (params, callback) => {
        callback(null, { success: true });
    });
});

afterAll(async () => {
    AWSMock.restore('DynamoDB.DocumentClient');
    const mockRedisClient = require('redis').createClient();
    await mockRedisClient.quit();
});

describe("Testing user register", () => {
    it('should handle null email', async () => {
        const res = await request(app)
            .post('/user/register')
            .send({
                firstName: 'Marcus',
                lastName: 'Ky'
            })
            .expect(400)
    });

    it('should handle null first name', async () => {
        await request(app)
        .post('/user/register')
        .send({
            email: 'mky@gmail.com',
            lastName: 'Ky'
        })
        .expect(400)
    });

    it('should handle null last name', async () => {
        await request(app)
        .post('/user/register')
        .send({
            email: 'mky@gmail.com',
            firstName: 'Marcus'
        })
        .expect(400)
    });

    it('should handle invalid email', async () => {
        await request(app)
            .post('/user/register')
            .send({
                email: 'invalidemail',
                firstName: 'Marcus',
                lastName: 'Ky'
            })
            .expect(400)
            .then((res) => {
                expect(res.body.error).toBe('Invalid email format');
            });
    });

    it('should handle invalid first name', async () => {
        await request(app)
            .post('/user/register')
            .send({
                email: 'mky@gmail.com',
                firstName: '123456',
                lastName: 'Ky'
            })
            .expect(400)
            .then((res) => {
                expect(res.body.error).toBe('Invalid name format');
            });
    });

    it('should handle invalid last name', async () => {
        await request(app)
            .post('/user/register')
            .send({
                email: 'mky@gmail.com',
                firstName: 'Marcus',
                lastName: '12'
            })
            .expect(400)
            .then((res) => {
                expect(res.body.error).toBe('Invalid name format');
            });
    });

    it('should handle excessively long first name', async () => {
        await request(app)
            .post('/user/register')
            .send({
                email: 'mky@gmail.com',
                firstName: '123456',
                lastName: 'Ky'
            })
            .expect(400)
            .then((res) => {
                expect(res.body.error).toBe('Invalid name format');
            });    
    });

    it('should handle excessively long last name', async () => {
        await request(app)
            .post('/user/register')
            .send({
                email: 'mky@gmail.com',
                firstName: 'Marcus',
                lastName: '12'
            })
            .expect(400)
            .then((res) => {
                expect(res.body.error).toBe('Invalid name format');
            });    
    });

    it('should handle an already existing user', async () => {
        await request(app)
            .post('/user/register')
            .send({
                email: 'abc@email.com',
                firstName: 'Marcus',
                lastName: 'Ky'
            });

        await request(app)
            .post('/user/register')
            .send({
                email: 'abc@email.com',
                firstName: 'Marcus',
                lastName: 'Ky'
            })
            .expect(200)
            .then((res) => {
                expect(res.body.error).toBe('User already exists');
            });
    });

    it('should correctly register a new user', async () => {
        await request(app)
            .post('/user/register')
            .send({
                email: 'mky@email.com',
                firstName: 'Marcus',
                lastName: 'Ky'
            })
            .expect(200);
    });
});