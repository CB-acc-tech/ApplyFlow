import { z } from 'zod';
import mongoose from 'mongoose';

export { registerSchema, loginSchema } from '@applyflow/shared/validators/auth.js';
export {
  createApplicationSchema,
  updateApplicationSchema,
  updateStatusSchema,
  listApplicationsQuerySchema,
  exportApplicationsQuerySchema,
  boardQuerySchema,
} from '@applyflow/shared/validators/application.js';

export const objectIdParamSchema = z.object({
  id: z.string().refine((val) => mongoose.isValidObjectId(val), {
    message: 'Invalid application identifier format.',
  }),
});
