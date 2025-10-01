import { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../types/user';

export interface AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

export const errorHandler = (
  error: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const statusCode = error.statusCode || 500;
  const isProduction = process.env.NODE_ENV === 'production';

  console.error('Error occurred:', {
    message: error.message,
    stack: error.stack,
    url: _req.url,
    method: _req.method,
    timestamp: new Date().toISOString(),
  });

  const response: ApiResponse<never> = {
    success: false,
    error: isProduction ? 'Internal server error' : error.message,
    message: 'An error occurred while processing your request',
  };

  if (!isProduction) {
    (response as any).stack = error.stack;
  }

  res.status(statusCode).json(response);
};

export const notFoundHandler = (
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const response: ApiResponse<never> = {
    success: false,
    error: 'Not found',
    message: `Route ${req.method} ${req.path} not found`,
  };

  res.status(404).json(response);
};

export const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
