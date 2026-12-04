import type { Request, Response, NextFunction } from 'express';

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  console.error('Error:', err);
  
  if (res.headersSent) return;
  
  res.status(500).json({
    error: 'An unexpected error occurred. Please try again later.',
  });
}

export function notFound(_req: Request, res: Response): void {
  res.status(404).json({ error: 'Endpoint not found.' });
}
