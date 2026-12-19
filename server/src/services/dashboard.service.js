import mongoose from 'mongoose';
import { APPLICATION_STATUSES } from '@applyflow/shared/constants/application.js';
import { getTodayDateString, addDaysToDateString } from '@applyflow/shared/utils/date.js';
import { Application } from '../models/Application.js';

function formatShortDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function buildWeeklyBuckets(weeksCount = 6) {
  const today = getTodayDateString();
  const buckets = [];
  for (let i = weeksCount - 1; i >= 0; i -= 1) {
    const endDate = addDaysToDateString(today, -i * 7);
    const startDate = addDaysToDateString(endDate, -6);
    buckets.push({
      label: formatShortDate(startDate),
      rangeLabel: `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`,
      startDate,
      endDate,
      count: 0,
    });
  }
  return buckets;
}

export async function getDashboardSummary(userId) {
  const ownerId = new mongoose.Types.ObjectId(userId);
  const today = getTodayDateString();
  const buckets = buildWeeklyBuckets(6);
  const earliestBucketDate = buckets[0].startDate;

  const [statusAgg, activityAgg, recentDocs, followUpDocs] = await Promise.all([
    Application.aggregate([
      { $match: { userId: ownerId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.aggregate([
      {
        $match: {
          userId: ownerId,
          appliedAt: { $ne: null, $gte: earliestBucketDate, $lte: today },
        },
      },
      { $group: { _id: '$appliedAt', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Application.find({ userId: ownerId }).sort({ updatedAt: -1, _id: -1 }).limit(5),
    Application.find({
      userId: ownerId,
      followUpAt: mongoose.trusted({ $ne: null, $type: 'string' }),
    })
      .sort({ followUpAt: 1, updatedAt: -1 })
      .limit(5),
  ]);

  const statusCounts = APPLICATION_STATUSES.reduce((acc, status) => {
    acc[status] = 0;
    return acc;
  }, {});

  let totalApplications = 0;
  for (const row of statusAgg) {
    if (Object.prototype.hasOwnProperty.call(statusCounts, row._id)) {
      statusCounts[row._id] = row.count;
      totalApplications += row.count;
    }
  }

  for (const row of activityAgg) {
    const dateStr = row._id;
    const bucket = buckets.find((b) => dateStr >= b.startDate && dateStr <= b.endDate);
    if (bucket) {
      bucket.count += row.count;
    }
  }

  const submittedCount =
    statusCounts.APPLIED + statusCounts.INTERVIEW + statusCounts.OFFER + statusCounts.REJECTED;
  const progressedCount = statusCounts.INTERVIEW + statusCounts.OFFER;
  const interviewRate =
    submittedCount > 0 ? Math.round((progressedCount / submittedCount) * 100) : 0;

  const upcomingFollowUps = followUpDocs.map((doc) => {
    const item = doc.toJSON();
    let urgency = 'UPCOMING';
    if (item.followUpAt < today) urgency = 'OVERDUE';
    else if (item.followUpAt === today) urgency = 'TODAY';
    return { ...item, urgency };
  });

  return {
    totalApplications,
    statusCounts,
    interviewRate,
    referenceDate: today,
    applicationActivity: buckets.map(({ label, rangeLabel, count }) => ({
      label,
      rangeLabel,
      count,
    })),
    recentApplications: recentDocs.map((doc) => doc.toJSON()),
    upcomingFollowUps,
  };
}
