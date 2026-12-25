import { Response } from 'express';
import { ApiResponse } from '../types/index.js';

export const sendSuccess = <T>(res: Response, data: T, statusCode = 200): void => {
  const payload: ApiResponse<T> = {
    success: true,
    data,
    error: null,
  };
  res.status(statusCode).json(payload);
};
