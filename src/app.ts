import express from 'express';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { createClient } from 'redis';
import userRoutes from './routes/userRoutes';
import fetchRoutes from './routes/fetchRoutes';
import analysisRoutes from './routes/analysisRoutes';
import graphRoutes from './routes/graphRoutes';
import { errorHandler } from './middleware/errorHandler';
import dotenv from 'dotenv';
import path from 'path';
import cors from 'cors';

dotenv.config();

export const redisClient = createClient({
    username: 'default',
    password: process.env.REDIS_PASSWORD,
    socket: {
        host: 'redis-13458.c14.us-east-1-3.ec2.redns.redis-cloud.com',
        port: 13458,
        tls: {
            rejectUnauthorized: false, // Temporary bypass
            minVersion: 'TLSv1.2'
        } as any
    },
});

redisClient.connect().then();

const client = new DynamoDBClient({
    region: process.env.AWS_REGION,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
        sessionToken: process.env.AWS_SESSION_TOKEN || '',
    },
});

export const dbClient = DynamoDBDocumentClient.from(client);

const app = express();
app.use(cors());

// const publicPath = path.join(__dirname, '../public');
// app.use(express.static(publicPath));

app.use(express.json());
// API Routes
app.use('/user', userRoutes);
app.use('/fetch', fetchRoutes);
app.use('/analysis', analysisRoutes);
app.use('/graph', graphRoutes);

// Error-handling middleware
app.use(errorHandler);

export default app;