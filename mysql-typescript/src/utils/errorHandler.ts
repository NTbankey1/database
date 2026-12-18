import { Request, Response, NextFunction } from 'express';

export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export const errorHandler = (
  err: Error | AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
    });
    return;
  }

  // MySQL/Prisma specific errors
  if (err.message.includes('Unique constraint')) {
    res.status(409).json({
      error: 'Duplicate entry. This record already exists.',
    });
    return;
  }

  if (err.message.includes('Foreign key constraint')) {
    res.status(400).json({
      error: 'Invalid reference. Related record does not exist.',
    });
    return;
  }

  // Default error
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
};

