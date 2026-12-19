import { describe, it, expect } from 'vitest';
import { getTodayDateString, addDaysToDateString } from '@applyflow/shared/utils/date.js';
import { registerAndAuthenticate } from './helpers.js';

const today = getTodayDateString();
const daysAgo = (n) => addDaysToDateString(today, -n);
const daysAhead = (n) => addDaysToDateString(today, n);

describe('Dashboard, Board, and Follow-ups APIs', () => {
  it('returns zeroed statistics for a new empty account', async () => {
    const { agent } = await registerAndAuthenticate();
    const res = await agent.get('/api/v1/dashboard/summary');

    expect(res.status).toBe(200);
    expect(res.body.data.totalApplications).toBe(0);
    expect(res.body.data.interviewRate).toBe(0);
    expect(res.body.data.statusCounts).toEqual({
      WISHLIST: 0,
      APPLIED: 0,
      INTERVIEW: 0,
      OFFER: 0,
      REJECTED: 0,
    });
    expect(res.body.data.recentApplications).toEqual([]);
    expect(res.body.data.upcomingFollowUps).toEqual([]);
    expect(res.body.data.applicationActivity).toHaveLength(6);
  });

  it('aggregates accurate counts and updates immediately when status changes', async () => {
    const { agent } = await registerAndAuthenticate();

    await agent.post('/api/v1/applications').send({
      company: 'Stripe',
      position: 'Engineer',
      status: 'APPLIED',
      appliedAt: daysAgo(1),
    });

    const second = await agent.post('/api/v1/applications').send({
      company: 'Linear',
      position: 'Engineer',
      status: 'APPLIED',
      appliedAt: daysAgo(2),
    });

    const before = await agent.get('/api/v1/dashboard/summary');
    expect(before.body.data.totalApplications).toBe(2);
    expect(before.body.data.statusCounts.APPLIED).toBe(2);
    expect(before.body.data.statusCounts.INTERVIEW).toBe(0);
    expect(before.body.data.interviewRate).toBe(0);

    await agent
      .patch(`/api/v1/applications/${second.body.data.id}/status`)
      .send({ status: 'INTERVIEW' });

    const after = await agent.get('/api/v1/dashboard/summary');
    expect(after.body.data.statusCounts.APPLIED).toBe(1);
    expect(after.body.data.statusCounts.INTERVIEW).toBe(1);
    expect(after.body.data.interviewRate).toBe(50);
  });

  it('categorizes follow-ups into overdue, today, and upcoming, and removes completed reminders', async () => {
    const { agent } = await registerAndAuthenticate();

    const overdueApp = await agent.post('/api/v1/applications').send({
      company: 'OverdueCo',
      position: 'Dev',
      status: 'APPLIED',
      appliedAt: daysAgo(5),
      followUpAt: daysAgo(2),
    });
    await agent.post('/api/v1/applications').send({
      company: 'TodayCo',
      position: 'Dev',
      status: 'INTERVIEW',
      appliedAt: daysAgo(4),
      followUpAt: today,
    });
    await agent.post('/api/v1/applications').send({
      company: 'UpcomingCo',
      position: 'Dev',
      status: 'WISHLIST',
      followUpAt: daysAhead(3),
    });

    const res = await agent.get('/api/v1/applications/follow-ups');
    expect(res.status).toBe(200);
    expect(res.body.data.counts).toEqual({
      overdue: 1,
      today: 1,
      upcoming: 1,
      total: 3,
    });
    expect(res.body.data.overdue[0].company).toBe('OverdueCo');
    expect(res.body.data.today[0].company).toBe('TodayCo');
    expect(res.body.data.upcoming[0].company).toBe('UpcomingCo');

    // Mark overdue follow-up completed
    const completeRes = await agent
      .patch(`/api/v1/applications/${overdueApp.body.data.id}`)
      .send({ completeFollowUp: true });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.followUpAt).toBeNull();
    expect(completeRes.body.data.lastFollowUpCompletedAt).toBeTruthy();

    const afterComplete = await agent.get('/api/v1/applications/follow-ups');
    expect(afterComplete.body.data.counts.overdue).toBe(0);
    expect(afterComplete.body.data.counts.total).toBe(2);
  });

  it('returns health check with database status', async () => {
    const { agent } = await registerAndAuthenticate();
    const res = await agent.get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database).toBe('connected');
  });
});
