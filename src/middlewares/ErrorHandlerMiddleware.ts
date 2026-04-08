import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';

interface ErrorResponse {
  statusCode: number;
  message: string;
  error: string;
}

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (err instanceof AppError) {
    console.warn(`${req.method} ${req.originalUrl} -> ${err.statusCode} ${err.message}`);

    const response: ErrorResponse = {
      statusCode: err.statusCode,
      message: err.message,
      error: err.error,
    };
    res.status(err.statusCode).json(response);
    return;
  }

  console.error(`Unexpected error on ${req.method} ${req.originalUrl}:`, err);

  const response: ErrorResponse = {
    statusCode: 500,
    message: 'Internal Server Error',
    error: 'Internal Server Error',
  };
  res.status(500).json(response);
}
