import { z } from 'zod';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

export const PaginationSchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val !== undefined ? parseInt(val, 10) : DEFAULT_PAGE))
    .refine((n) => !isNaN(n), { message: 'page must be a valid integer' })
    .pipe(z.number().int().positive()),
  limit: z
    .string()
    .optional()
    .transform((val) => (val !== undefined ? parseInt(val, 10) : DEFAULT_LIMIT))
    .refine((n) => !isNaN(n), { message: 'limit must be a valid integer' })
    .pipe(z.number().int().positive().max(MAX_LIMIT)),
});

export type PaginationDto = z.infer<typeof PaginationSchema>;
