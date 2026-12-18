import { Request, Response, NextFunction } from 'express';

/**
 * Error Handler Middleware
 * 
 * Xử lý lỗi tập trung cho toàn bộ ứng dụng
 */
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
  let statusCode = 500;
  let message = 'Internal Server Error';

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err instanceof Error) {
    message = err.message;

    // Xử lý các lỗi MongoDB phổ biến
    if (err.name === 'ValidationError') {
      statusCode = 400;
      message = 'Dữ liệu không hợp lệ';
    } else if (err.name === 'CastError') {
      statusCode = 400;
      message = 'ID không hợp lệ';
    } else if ((err as any).code === 11000) {
      statusCode = 409;
      message = 'Dữ liệu đã tồn tại';
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

export const notFoundHandler = (
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} không tồn tại`,
  });
};

