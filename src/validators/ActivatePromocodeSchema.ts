import { z } from 'zod';

export const ActivatePromocodeSchema = z.object({
  email: z.string().email(),
});

export type ActivatePromocodeDto = z.infer<typeof ActivatePromocodeSchema>;
