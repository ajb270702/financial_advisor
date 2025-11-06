import { HttpError } from '../middleware/errorHandler';
import crypto from 'crypto';
import { dbClient } from '../app';
import { GetCommand } from '@aws-sdk/lib-dynamodb';

export const validateRegisterInfo = (email: string, firstName: string, lastName: string): void => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const nameRegex = /^[A-Za-z]+$/;

    if (!emailRegex.test(email)) {
      throw new HttpError('Invalid email format', 400);
    }

    if (!nameRegex.test(firstName) || !nameRegex.test(lastName)) {
        throw new HttpError('Invalid name format', 400);
    }

    if (firstName.length > 16 || lastName.length > 16) {
        throw new HttpError('Name too long', 400);
    }
};

export const createHash = (string: string): string => {
    const hash = crypto.createHash('sha256');
    hash.update(string);
    return hash.digest('hex');
};

export const validateUser = async (apiKey: string) => {
    const user = await dbClient.send(new GetCommand({
        TableName: 'RegisteredUsers-Staging',
        Key: { UserID: apiKey }
    }));

    if (!user.Item) {
        throw new HttpError('Invalid API Key', 400);
    }
};
