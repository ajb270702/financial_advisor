import { Request, Response, NextFunction } from 'express';

export class HttpError extends Error {
    status: number;
  
    constructor(message: string, status: number = 500) {
      super(message);
      this.status = status;
    }
}

export const errorHandler = (err: HttpError, req: Request, res: Response, next: NextFunction) => {
    const status = (err as any).status || 500; // Default to 500 if status is missing
    const message = err.message || 'Internal Server Error';

    res.status(status).json({
        error: message,
        statusCode: status
    });
};