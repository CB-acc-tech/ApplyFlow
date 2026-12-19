import { z } from 'zod';
import {
  APPLICATION_STATUSES,
  ACTIVE_APPLICATION_STATUSES,
  WORK_MODES,
  JOB_TYPES,
  SORTABLE_APPLICATION_FIELDS,
} from '../constants/application.js';
import { getTodayDateString, isValidCalendarDate } from '../utils/date.js';

const emptyToNull = (val) => {
  if (val === undefined) return undefined;
  if (val === null) return null;
  if (typeof val === 'string' && val.trim() === '') return null;
  return typeof val === 'string' ? val.trim() : val;
};

const optionalText = (maxLen, label) =>
  z.preprocess(
    emptyToNull,
    z.string().max(maxLen, `${label} must be at most ${maxLen} characters.`).nullable().optional()
  );

const optionalUrl = z.preprocess(
  emptyToNull,
  z
    .string()
    .max(2048, 'Job URL must be at most 2048 characters.')
    .refine((value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    }, 'Job URL must be a valid http:// or https:// URL.')
    .nullable()
    .optional()
);

export const calendarDateStringSchema = z
  .string()
  .refine(isValidCalendarDate, 'Date must be a valid calendar date in YYYY-MM-DD format.');

const optionalCalendarDate = z.preprocess(
  emptyToNull,
  calendarDateStringSchema.nullable().optional()
);

const appliedAtSchema = z.preprocess(
  emptyToNull,
  calendarDateStringSchema
    .refine(
      (value) => value <= getTodayDateString(),
      'Application date cannot be in the future (UTC).'
    )
    .nullable()
    .optional()
);

export const applicationFieldsObject = z.object({
  company: z
    .string({ required_error: 'Company name is required.' })
    .trim()
    .min(1, 'Company name is required.')
    .max(100, 'Company name must be at most 100 characters.'),
  position: z
    .string({ required_error: 'Job position is required.' })
    .trim()
    .min(1, 'Job position is required.')
    .max(150, 'Job position must be at most 150 characters.'),
  status: z.enum(APPLICATION_STATUSES, {
    errorMap: () => ({ message: 'Please select a valid application status.' }),
  }),
  location: optionalText(120, 'Location'),
  workMode: z
    .enum(WORK_MODES, {
      errorMap: () => ({ message: 'Please select a valid work mode.' }),
    })
    .default('REMOTE'),
  jobType: z
    .enum(JOB_TYPES, {
      errorMap: () => ({ message: 'Please select a valid job type.' }),
    })
    .default('FULL_TIME'),
  jobUrl: optionalUrl,
  salary: optionalText(80, 'Salary'),
  appliedAt: appliedAtSchema,
  followUpAt: optionalCalendarDate,
  notes: optionalText(3000, 'Notes'),
});

export function validateApplicationBusinessRules(data, ctx) {
  if (ACTIVE_APPLICATION_STATUSES.includes(data.status) && !data.appliedAt) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['appliedAt'],
      message: 'Application date is required for submitted applications.',
    });
  }
}

export const createApplicationSchema = applicationFieldsObject
  .extend({
    status: z
      .enum(APPLICATION_STATUSES, {
        errorMap: () => ({ message: 'Please select a valid application status.' }),
      })
      .default('WISHLIST'),
  })
  .superRefine(validateApplicationBusinessRules);

// Important: Do NOT attach defaults to PATCH schema so omitted fields remain undefined
// and never overwrite existing values in MongoDB.
export const updateApplicationSchema = z
  .object({
    company: z
      .string()
      .trim()
      .min(1, 'Company name is required.')
      .max(100, 'Company name must be at most 100 characters.')
      .optional(),
    position: z
      .string()
      .trim()
      .min(1, 'Job position is required.')
      .max(150, 'Job position must be at most 150 characters.')
      .optional(),
    status: z
      .enum(APPLICATION_STATUSES, {
        errorMap: () => ({ message: 'Please select a valid application status.' }),
      })
      .optional(),
    location: optionalText(120, 'Location'),
    workMode: z
      .enum(WORK_MODES, {
        errorMap: () => ({ message: 'Please select a valid work mode.' }),
      })
      .optional(),
    jobType: z
      .enum(JOB_TYPES, {
        errorMap: () => ({ message: 'Please select a valid job type.' }),
      })
      .optional(),
    jobUrl: optionalUrl,
    salary: optionalText(80, 'Salary'),
    appliedAt: appliedAtSchema,
    followUpAt: optionalCalendarDate,
    notes: optionalText(3000, 'Notes'),
    completeFollowUp: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update.',
  });

export const updateStatusSchema = z.object({
  status: z.enum(APPLICATION_STATUSES, {
    errorMap: () => ({ message: 'Please select a valid application status.' }),
  }),
});

export const listApplicationsQuerySchema = z.object({
  search: z.string().trim().max(120, 'Search query is too long.').optional().default(''),
  status: z
    .enum(APPLICATION_STATUSES, {
      errorMap: () => ({ message: 'Invalid status filter.' }),
    })
    .optional(),
  workMode: z
    .enum(WORK_MODES, {
      errorMap: () => ({ message: 'Invalid work mode filter.' }),
    })
    .optional(),
  sortBy: z
    .enum(SORTABLE_APPLICATION_FIELDS, {
      errorMap: () => ({ message: 'Invalid sort field.' }),
    })
    .optional()
    .default('updatedAt'),
  sortOrder: z
    .enum(['asc', 'desc'], {
      errorMap: () => ({ message: 'Sort order must be asc or desc.' }),
    })
    .optional()
    .default('desc'),
  page: z.coerce
    .number({ invalid_type_error: 'Page must be a positive integer.' })
    .int('Page must be an integer.')
    .min(1, 'Page must be at least 1.')
    .optional()
    .default(1),
  limit: z.coerce
    .number({ invalid_type_error: 'Limit must be a positive integer.' })
    .int('Limit must be an integer.')
    .min(1, 'Limit must be at least 1.')
    .max(100, 'Limit cannot exceed 100.')
    .optional()
    .default(10),
});

export const exportApplicationsQuerySchema = z.object({
  search: z.string().trim().max(120, 'Search query is too long.').optional().default(''),
  status: z.enum(APPLICATION_STATUSES).optional(),
  workMode: z.enum(WORK_MODES).optional(),
  sortBy: z.enum(SORTABLE_APPLICATION_FIELDS).optional().default('updatedAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

export const boardQuerySchema = z.object({
  search: z.string().trim().max(120, 'Search query is too long.').optional().default(''),
  workMode: z.enum(WORK_MODES).optional(),
});

// Used in React Hook Form for creating and editing applications.
export const applicationFormSchema = createApplicationSchema;
