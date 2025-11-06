// Mock the redis package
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

import { HttpError } from '../../src/middleware/errorHandler';
import { createHash, validateRegisterInfo, validateUser } from '../../src/utils/authHelper';

afterAll(async () => {
    const mockRedisClient = require('redis').createClient();
    await mockRedisClient.quit();
});

describe('Validating user register information', () => {
    it('should correctly handle invalid email', () => {
        const email = 'invalidemail';
        const firstName = 'Marcus';
        const lastName = 'Ky';

        try {
            validateRegisterInfo(email, firstName, lastName);
        } catch(e: any) {
            expect(e).toBeInstanceOf(HttpError);
            expect(e.message).toBe('Invalid email format');
            expect(e.status).toBe(400);
        }
    });

    it('should correctly handle invalid first name', () => {
        const email = 'mky@email.com';
        const firstName = '123456';
        const lastName = 'Ky';

        try {
            validateRegisterInfo(email, firstName, lastName);
        } catch(e: any) {
            expect(e).toBeInstanceOf(HttpError);
            expect(e.message).toBe('Invalid name format');
            expect(e.status).toBe(400);
        }
    });

    it('should correctly handle invalid last name', () => {
        const email = 'mky@email.com';
        const firstName = 'Marcus';
        const lastName = '12';

        try {
            validateRegisterInfo(email, firstName, lastName);
        } catch(e: any) {
            expect(e).toBeInstanceOf(HttpError);
            expect(e.message).toBe('Invalid name format');
            expect(e.status).toBe(400);
        }
    });

    it('should correctly handle when first name is too long', () => {
        const email = 'mky@email.com';
        const firstName = 'Somereallylongname';
        const lastName = 'Ky';

        try {
            validateRegisterInfo(email, firstName, lastName);
        } catch(e: any) {
            expect(e).toBeInstanceOf(HttpError);
            expect(e.message).toBe('Name too long');
            expect(e.status).toBe(400);
        }
    });

    it('should correctly handle when last name is too long', () => {
        const email = 'mky@email.com';
        const firstName = 'Marcus';
        const lastName = 'Somereallylongname';

        try {
            validateRegisterInfo(email, firstName, lastName);
        } catch(e: any) {
            expect(e).toBeInstanceOf(HttpError);
            expect(e.message).toBe('Name too long');
            expect(e.status).toBe(400);
        }
    });

    it('should correctly validate valid user information', () => {
        const email = 'mky@email.com';
        const firstName = 'Marcus';
        const lastName = 'Ky';
        expect(() => validateRegisterInfo(email, firstName, lastName)).not.toThrow();
    });
});

describe('Testing hashing function', () => {
    it('should correctly return a hexadecimal hash for a string', () => {
        let res1 = createHash('hello');
        let res2 = createHash('hello');
        expect(res1).toEqual(res2);

        res1 = createHash('mock@email.com');
        res2 = createHash('mock@email.com');
        expect(res1).toEqual(res2);
    });
});

describe('Validating user api keys', () => {
    it('should correctly handle an invalid api key', async () => {
        const apiKey = 'fakekey';
        try {
            await validateUser(apiKey);
        } catch(e: any) {
            expect(e).toBeInstanceOf(HttpError);
            expect(e.message).toBe('Invalid API Key');
            expect(e.status).toEqual(400);
        }
    });

    it('should correctly find an existing api key', async () => {
        const apiKey = '06df4a9dc8db62816bff8269e52aef2487782b0b8aa5c391581f1642b481c572';
        expect(async () => await validateUser(apiKey)).not.toThrow();
    });
});
