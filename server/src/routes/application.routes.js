import { Router } from 'express';
import * as applicationController from '../controllers/application.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createApplicationSchema,
  updateApplicationSchema,
  updateStatusSchema,
  listApplicationsQuerySchema,
  exportApplicationsQuerySchema,
  boardQuerySchema,
  objectIdParamSchema,
} from '../validators/index.js';

const router = Router();

// All application routes require an authenticated user.
router.use(authenticate);

// Static routes MUST be registered before the dynamic /:id route.
router.get('/board', validate(boardQuerySchema, 'query'), asyncHandler(applicationController.board));

router.get('/follow-ups', asyncHandler(applicationController.followUps));

router.get(
  '/export',
  validate(exportApplicationsQuerySchema, 'query'),
  asyncHandler(applicationController.exportCsv)
);

// Core CRUD routes
router.post(
  '/',
  validate(createApplicationSchema),
  asyncHandler(applicationController.create)
);

router.get(
  '/',
  validate(listApplicationsQuerySchema, 'query'),
  asyncHandler(applicationController.list)
);

router.get(
  '/:id',
  validate(objectIdParamSchema, 'params'),
  asyncHandler(applicationController.getById)
);

router.patch(
  '/:id/status',
  validate(objectIdParamSchema, 'params'),
  validate(updateStatusSchema),
  asyncHandler(applicationController.updateStatus)
);

router.patch(
  '/:id',
  validate(objectIdParamSchema, 'params'),
  validate(updateApplicationSchema),
  asyncHandler(applicationController.update)
);

router.delete(
  '/:id',
  validate(objectIdParamSchema, 'params'),
  asyncHandler(applicationController.remove)
);

export default router;
