import { Request, Response, NextFunction } from 'express';

export function notFound(req: Request, _res: Response, next: NextFunction) {
  next({ statusCode: 404, message: `Route not found: ${req.method} ${req.originalUrl}` });
}
