import { Request, Response, NextFunction } from 'express';
import { validateRegisterInfo, createHash } from '../utils/authHelper';
import { dbClient } from '../app';
import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { HttpError } from '../middleware/errorHandler';

export const registerUser = async (req: Request, res: Response, next: NextFunction) => {
    const { email, firstName, lastName } = req.body;
    try {
        if (!email || !firstName || !lastName) {
            throw new HttpError('Missing field', 400);
        }
        validateRegisterInfo(email, firstName, lastName);

        const hash: string = createHash(email.toUpperCase() + process.env.SECRETKEY);

        const paramsPOST = {
            TableName: 'RegisteredUsers-Staging',
            Item: {
                UserID: hash,
                email: email,
                firstName: firstName,
                lastName: lastName
            },
            ConditionExpression: 'attribute_not_exists(UserID)'
        };

        await dbClient.send(new PutCommand(paramsPOST));
        res.status(200).json({
            message: 'You have been Successfully Registered',
            apiKey: `${hash}`
        });
    } catch (err: any) {
        if (err.name === 'ConditionalCheckFailedException') {
            res.status(200).json({ error: 'User already exists' });
        } else {
            next(err);
        }
    }
};