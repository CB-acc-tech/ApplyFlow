import mongoose from 'mongoose';
import {
  APPLICATION_STATUSES,
  WORK_MODES,
  JOB_TYPES,
} from '@applyflow/shared/constants/application.js';
import { isValidCalendarDate } from '@applyflow/shared/utils/date.js';

const calendarDateValidator = {
  validator: (value) => value === null || value === undefined || isValidCalendarDate(value),
  message: 'Date must be a valid calendar date in YYYY-MM-DD format.',
};

const httpUrlValidator = {
  validator: (value) => {
    if (value === null || value === undefined || value === '') return true;
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  },
  message: 'Job URL must be a valid http:// or https:// URL.',
};

const applicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner userId is required.'],
    },
    company: {
      type: String,
      required: [true, 'Company name is required.'],
      trim: true,
      maxlength: [100, 'Company name must be at most 100 characters.'],
    },
    position: {
      type: String,
      required: [true, 'Job position is required.'],
      trim: true,
      maxlength: [150, 'Job position must be at most 150 characters.'],
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'WISHLIST',
      required: true,
    },
    location: {
      type: String,
      trim: true,
      maxlength: [120, 'Location must be at most 120 characters.'],
      default: null,
    },
    workMode: {
      type: String,
      enum: WORK_MODES,
      default: 'REMOTE',
      required: true,
    },
    jobType: {
      type: String,
      enum: JOB_TYPES,
      default: 'FULL_TIME',
      required: true,
    },
    jobUrl: {
      type: String,
      trim: true,
      maxlength: [2048, 'Job URL must be at most 2048 characters.'],
      validate: httpUrlValidator,
      default: null,
    },
    salary: {
      type: String,
      trim: true,
      maxlength: [80, 'Salary must be at most 80 characters.'],
      default: null,
    },
    appliedAt: {
      type: String,
      validate: calendarDateValidator,
      default: null,
    },
    followUpAt: {
      type: String,
      validate: calendarDateValidator,
      default: null,
    },
    lastFollowUpCompletedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [3000, 'Notes must be at most 3000 characters.'],
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        delete ret.userId;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        delete ret.userId;
        return ret;
      },
    },
  }
);

// Supports default application listing and recent applications sorted by latest update per user.
applicationSchema.index({ userId: 1, updatedAt: -1 });

// Supports filtering by status, Kanban board grouping, and dashboard status aggregations per user.
applicationSchema.index({ userId: 1, status: 1 });

// Supports querying and sorting active follow-up reminders per user.
applicationSchema.index({ userId: 1, followUpAt: 1 });

// Supports sorting by applied date and activity chart aggregations per user.
applicationSchema.index({ userId: 1, appliedAt: -1 });

export const Application = mongoose.model('Application', applicationSchema);
