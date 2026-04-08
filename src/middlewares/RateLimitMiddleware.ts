import { NextFunction, Request, Response } from 'express';
import { TooManyRequestsError } from '../errors/TooManyRequestsError';

interface RateLimitBucket {
  count: number;
  expiresAt: number;
}

const buckets = new Map<string, RateLimitBucket>();
const PURGE_INTERVAL_MS = 30_000;
let lastPurgeAt = 0;

function purgeExpiredBuckets(now: number): void {
  if (now - lastPurgeAt < PURGE_INTERVAL_MS) {
    return;
  }
  lastPurgeAt = now;
  for (const [key, bucket] of buckets.entries()) {
    if (bucket.expiresAt <= now) {
      buckets.delete(key);
    }
  }
}

export function clearRateLimitBuckets(): void {
  buckets.clear();
  lastPurgeAt = 0;
}

function getWindowMs(): number {
  return Number(process.env.ACTIVATION_RATE_LIMIT_WINDOW_MS ?? '60000');
}

function getMaxRequests(): number {
  return Number(process.env.ACTIVATION_RATE_LIMIT_MAX ?? '5');
}

export function validateRateLimitConfig(): void {
  const windowMs = getWindowMs();
  const maxRequests = getMaxRequests();
  if (!Number.isFinite(windowMs) || windowMs <= 0) {
    throw new Error(
      `ACTIVATION_RATE_LIMIT_WINDOW_MS must be a positive number, got: "${process.env.ACTIVATION_RATE_LIMIT_WINDOW_MS}"`,
    );
  }
  if (!Number.isFinite(maxRequests) || maxRequests <= 0) {
    throw new Error(
      `ACTIVATION_RATE_LIMIT_MAX must be a positive number, got: "${process.env.ACTIVATION_RATE_LIMIT_MAX}"`,
    );
  }
}

export function activationRateLimit(req: Request, res: Response, next: NextFunction): void {
  const windowMs = getWindowMs();
  const maxRequests = getMaxRequests();
  const bucketKey = `${req.ip}:${req.params.id}`;
  const now = Date.now();

  purgeExpiredBuckets(now);

  const currentBucket = buckets.get(bucketKey);

  if (!currentBucket || currentBucket.expiresAt <= now) {
    buckets.set(bucketKey, { count: 1, expiresAt: now + windowMs });
    next();
    return;
  }

  if (currentBucket.count >= maxRequests) {
    const retryAfterSeconds = Math.max(1, Math.ceil((currentBucket.expiresAt - now) / 1000));
    res.header('Retry-After', retryAfterSeconds.toString());
    next(new TooManyRequestsError('Too many activation attempts, please try again later'));
    return;
  }

  currentBucket.count += 1;
  buckets.set(bucketKey, currentBucket);
  next();
}
