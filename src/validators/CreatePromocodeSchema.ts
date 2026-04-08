import { z } from 'zod';

const MAX_PROMOCODE_LENGTH = 64;
const MAX_PROMOCODE_ACTIVATIONS = 100000;
const PROMOCODE_PATTERN = /^[A-Za-z0-9_-]+$/;

export const CreatePromocodeSchema = z.object({
  code: z
    .string()
    .min(1)
    .max(MAX_PROMOCODE_LENGTH)
    .regex(PROMOCODE_PATTERN, 'code may only contain letters, numbers, hyphens, and underscores'),
  discount: z.number().int().min(1).max(99),
  maxActivations: z.number().int().positive().max(MAX_PROMOCODE_ACTIVATIONS),
  expiresAt: z
    .string()
    .datetime({ offset: true })
    .refine((val) => new Date(val) > new Date(), {
      message: 'expiresAt must be a future date',
    }),
});

export type CreatePromocodeDto = z.infer<typeof CreatePromocodeSchema>;
