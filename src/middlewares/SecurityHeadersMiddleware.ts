import { NextFunction, Request, Response } from 'express';

export function applySecurityHeaders(req: Request, res: Response, next: NextFunction): void {
  res.header('Content-Security-Policy', [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "connect-src 'self'",
    "font-src 'self'",
    "frame-ancestors 'none'",
  ].join('; '));
  res.header('Cross-Origin-Resource-Policy', 'cross-origin');
  res.header('Referrer-Policy', 'no-referrer');
  res.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.header('X-Content-Type-Options', 'nosniff');
  res.header('X-Frame-Options', 'DENY');
  res.header('X-Permitted-Cross-Domain-Policies', 'none');

  next();
}
