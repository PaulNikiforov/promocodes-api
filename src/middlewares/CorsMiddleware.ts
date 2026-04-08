import { NextFunction, Request, Response } from 'express';
import { ForbiddenError } from '../errors/ForbiddenError';

const ALLOW_HEADERS = 'Content-Type, X-API-Key';
const ALLOW_METHODS = 'GET,POST,DELETE,OPTIONS';
const ORIGIN_WILDCARD = '*';

function getAllowedOrigins(): string[] {
  const origins = process.env.CORS_ORIGIN ?? '';

  return origins
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

export function corsPolicy(req: Request, res: Response, next: NextFunction): void {
  const requestOrigin = req.header('origin');

  if (!requestOrigin) {
    next();
    return;
  }

  const allowedOrigins = getAllowedOrigins();
  const allowAllOrigins = allowedOrigins.includes(ORIGIN_WILDCARD);

  if (!allowAllOrigins && !allowedOrigins.includes(requestOrigin)) {
    next(new ForbiddenError('CORS origin not allowed'));
    return;
  }

  res.header('Access-Control-Allow-Origin', allowAllOrigins ? ORIGIN_WILDCARD : requestOrigin);
  res.header('Access-Control-Allow-Credentials', 'false');
  res.header('Access-Control-Allow-Headers', ALLOW_HEADERS);
  res.header('Access-Control-Allow-Methods', ALLOW_METHODS);
  res.header('Access-Control-Max-Age', '86400');
  res.header('Vary', 'Origin');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  next();
}
