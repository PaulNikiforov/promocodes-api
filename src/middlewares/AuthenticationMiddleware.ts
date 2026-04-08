import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { ForbiddenError } from '../errors/ForbiddenError';
import { UnauthorizedError } from '../errors/UnauthorizedError';
import { resolveSwaggerDevAuthRole } from '../utils/SwaggerDevAuth';

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

const API_KEY_HEADER = 'x-api-key';
const PLACEHOLDER_KEY_PATTERNS = ['change-me', 'replace-with-a-random'];

function getConfiguredApiKeys(): { apiKey: string; adminApiKey: string } {
  const apiKey = process.env.API_KEY;
  const adminApiKey = process.env.ADMIN_API_KEY;

  if (!apiKey || !adminApiKey) {
    throw new Error('API_KEY and ADMIN_API_KEY environment variables must be set');
  }

  const usesPlaceholderSecret = [apiKey, adminApiKey].some((value) =>
    PLACEHOLDER_KEY_PATTERNS.some((pattern) => value.includes(pattern)),
  );

  if (usesPlaceholderSecret) {
    throw new Error('API_KEY and ADMIN_API_KEY must be replaced with unique non-placeholder values');
  }

  if (apiKey === adminApiKey) {
    throw new Error('API_KEY and ADMIN_API_KEY must be different');
  }

  return { apiKey, adminApiKey };
}

function resolveApiRole(providedApiKey?: string): 'client' | 'admin' {
  if (!providedApiKey) {
    throw new UnauthorizedError(`Missing ${API_KEY_HEADER} header`);
  }

  const swaggerDevAuthRole = resolveSwaggerDevAuthRole(providedApiKey);
  if (swaggerDevAuthRole) {
    return swaggerDevAuthRole;
  }

  const { apiKey, adminApiKey } = getConfiguredApiKeys();

  if (timingSafeStringEqual(providedApiKey, adminApiKey)) {
    return 'admin';
  }

  if (timingSafeStringEqual(providedApiKey, apiKey)) {
    return 'client';
  }

  throw new UnauthorizedError('Invalid API key');
}

export function validateSecurityConfig(): void {
  getConfiguredApiKeys();
}

export function authenticateApiKey(req: Request, res: Response, next: NextFunction): void {
  try {
    res.locals.authRole = resolveApiRole(req.header(API_KEY_HEADER) ?? undefined);
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdminRole(req: Request, res: Response, next: NextFunction): void {
  if (res.locals.authRole !== 'admin') {
    next(new ForbiddenError('Admin API key required'));
    return;
  }

  next();
}
