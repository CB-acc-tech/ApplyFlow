import mongoose from 'mongoose';
import {
  APPLICATION_STATUSES,
  ACTIVE_APPLICATION_STATUSES,
  SORTABLE_APPLICATION_FIELDS,
} from '@applyflow/shared/constants/application.js';
import { getTodayDateString } from '@applyflow/shared/utils/date.js';
import { Application } from '../models/Application.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex } from '../utils/escapeRegex.js';

const UPDATABLE_FIELDS = [
  'company',
  'position',
  'status',
  'location',
  'workMode',
  'jobType',
  'jobUrl',
  'salary',
  'appliedAt',
  'followUpAt',
  'notes',
];

function buildFilterQuery(userId, { search, status, workMode } = {}) {
  const filter = { userId };

  if (status && APPLICATION_STATUSES.includes(status)) {
    filter.status = status;
  }

  if (workMode) {
    filter.workMode = workMode;
  }

  if (search && search.trim().length > 0) {
    const safePattern = escapeRegex(search.trim());
    const regex = new RegExp(safePattern, 'i');
    filter.$or = [{ company: regex }, { position: regex }];
  }

  return filter;
}

function buildSortOption(sortBy = 'updatedAt', sortOrder = 'desc') {
  const safeField = SORTABLE_APPLICATION_FIELDS.includes(sortBy) ? sortBy : 'updatedAt';
  const direction = sortOrder === 'asc' ? 1 : -1;
  // Deterministic tie-breaker so pagination never skips or duplicates rows.
  return { [safeField]: direction, _id: -1 };
}

function pickAllowedFields(source) {
  const picked = {};
  for (const field of UPDATABLE_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(source, field) && source[field] !== undefined) {
      picked[field] = source[field];
    }
  }
  return picked;
}

export async function createApplication(userId, payload) {
  const data = pickAllowedFields(payload);
  const status = data.status || 'WISHLIST';

  const application = await Application.create({
    ...data,
    status,
    userId,
  });

  return application.toJSON();
}

export async function listApplications(userId, query) {
  const { search, status, workMode, sortBy, sortOrder, page = 1, limit = 10 } = query;
  const filter = buildFilterQuery(userId, { search, status, workMode });
  const sort = buildSortOption(sortBy, sortOrder);
  const skip = (page - 1) * limit;

  const [applications, total] = await Promise.all([
    Application.find(filter).sort(sort).skip(skip).limit(limit),
    Application.countDocuments(filter),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    data: applications.map((doc) => doc.toJSON()),
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

export async function getApplicationById(userId, applicationId) {
  const application = await Application.findOne({ _id: applicationId, userId });
  if (!application) {
    throw new AppError('Application not found.', 404, 'NOT_FOUND');
  }
  return application.toJSON();
}

export async function updateApplication(userId, applicationId, payload) {
  const application = await Application.findOne({ _id: applicationId, userId });
  if (!application) {
    throw new AppError('Application not found.', 404, 'NOT_FOUND');
  }

  const updates = pickAllowedFields(payload);
  const nextStatus = updates.status ?? application.status;
  const explicitAppliedAtProvided = Object.prototype.hasOwnProperty.call(updates, 'appliedAt');
  let nextAppliedAt = explicitAppliedAtProvided ? updates.appliedAt : application.appliedAt;

  // Moving an undated Wishlist application into an active stage populates today's date
  // unless the user explicitly tried to clear appliedAt to null.
  if (
    ACTIVE_APPLICATION_STATUSES.includes(nextStatus) &&
    !nextAppliedAt &&
    !explicitAppliedAtProvided &&
    application.status === 'WISHLIST'
  ) {
    nextAppliedAt = getTodayDateString();
    updates.appliedAt = nextAppliedAt;
  }

  if (ACTIVE_APPLICATION_STATUSES.includes(nextStatus) && !nextAppliedAt) {
    throw new AppError(
      'Please correct the highlighted fields.',
      400,
      'VALIDATION_ERROR',
      { appliedAt: 'Application date is required for submitted applications.' }
    );
  }

  if (payload.completeFollowUp === true) {
    application.followUpAt = null;
    application.lastFollowUpCompletedAt = new Date();
  }

  for (const [key, value] of Object.entries(updates)) {
    application[key] = value;
  }

  await application.save();
  return application.toJSON();
}

export async function updateApplicationStatus(userId, applicationId, status) {
  const application = await Application.findOne({ _id: applicationId, userId });
  if (!application) {
    throw new AppError('Application not found.', 404, 'NOT_FOUND');
  }

  application.status = status;

  // Auto-populate appliedAt when moving an undated Wishlist application to an active stage.
  if (ACTIVE_APPLICATION_STATUSES.includes(status) && !application.appliedAt) {
    application.appliedAt = getTodayDateString();
  }

  await application.save();
  return application.toJSON();
}

export async function deleteApplication(userId, applicationId) {
  const deleted = await Application.findOneAndDelete({ _id: applicationId, userId });
  if (!deleted) {
    throw new AppError('Application not found.', 404, 'NOT_FOUND');
  }
  return { id: String(deleted._id) };
}

export async function getBoardApplications(userId, query) {
  const filter = buildFilterQuery(userId, {
    search: query.search,
    workMode: query.workMode,
  });

  const applications = await Application.find(filter).sort({ updatedAt: -1, _id: -1 });

  const columns = {
    WISHLIST: [],
    APPLIED: [],
    INTERVIEW: [],
    OFFER: [],
    REJECTED: [],
  };

  for (const doc of applications) {
    const item = doc.toJSON();
    if (columns[item.status]) {
      columns[item.status].push(item);
    }
  }

  return {
    columns,
    total: applications.length,
  };
}

export async function getFollowUps(userId) {
  const today = getTodayDateString();

  const applications = await Application.find({
    userId,
    followUpAt: mongoose.trusted({ $ne: null, $type: 'string' }),
  }).sort({ followUpAt: 1, updatedAt: -1 });

  const overdue = [];
  const todayList = [];
  const upcoming = [];

  for (const doc of applications) {
    const item = doc.toJSON();
    if (item.followUpAt < today) {
      overdue.push({ ...item, urgency: 'OVERDUE' });
    } else if (item.followUpAt === today) {
      todayList.push({ ...item, urgency: 'TODAY' });
    } else {
      upcoming.push({ ...item, urgency: 'UPCOMING' });
    }
  }

  return {
    referenceDate: today,
    overdue,
    today: todayList,
    upcoming,
    counts: {
      overdue: overdue.length,
      today: todayList.length,
      upcoming: upcoming.length,
      total: overdue.length + todayList.length + upcoming.length,
    },
  };
}

export async function getApplicationsForExport(userId, query) {
  const filter = buildFilterQuery(userId, {
    search: query.search,
    status: query.status,
    workMode: query.workMode,
  });
  const sort = buildSortOption(query.sortBy, query.sortOrder);

  const applications = await Application.find(filter).sort(sort);
  return applications.map((doc) => doc.toJSON());
}
