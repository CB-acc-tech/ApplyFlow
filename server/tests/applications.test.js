import { describe, it, expect } from 'vitest';
import { getTodayDateString, addDaysToDateString } from '@applyflow/shared/utils/date.js';
import { registerAndAuthenticate } from './helpers.js';

const today = getTodayDateString();
const daysAgo = (n) => addDaysToDateString(today, -n);
const daysAhead = (n) => addDaysToDateString(today, n);

describe('Applications API (/api/v1/applications)', () => {
  it('creates an application and returns persisted fields without userId leak', async () => {
    const { agent } = await registerAndAuthenticate();

    const res = await agent.post('/api/v1/applications').send({
      company: 'Microsoft',
      position: 'Full Stack Developer',
      status: 'APPLIED',
      location: 'Bengaluru',
      workMode: 'HYBRID',
      jobType: 'FULL_TIME',
      jobUrl: 'https://careers.microsoft.com/jobs/123',
      salary: '14–18 LPA',
      appliedAt: daysAgo(2),
      followUpAt: daysAhead(5),
      notes: 'Referred by engineering team.',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.company).toBe('Microsoft');
    expect(res.body.data.status).toBe('APPLIED');
    expect(res.body.data.userId).toBeUndefined();
    expect(res.body.data.id).toBeTruthy();
  });

  it('rejects missing company name', async () => {
    const { agent } = await registerAndAuthenticate();
    const res = await agent.post('/api/v1/applications').send({
      position: 'Engineer',
      status: 'WISHLIST',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.fields.company).toBeTruthy();
  });

  it('rejects missing position', async () => {
    const { agent } = await registerAndAuthenticate();
    const res = await agent.post('/api/v1/applications').send({
      company: 'Acme',
      status: 'WISHLIST',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.fields.position).toBeTruthy();
  });

  it('rejects invalid status enum', async () => {
    const { agent } = await registerAndAuthenticate();
    const res = await agent.post('/api/v1/applications').send({
      company: 'Acme',
      position: 'Engineer',
      status: 'HIRED_MAYBE',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.fields.status).toBeTruthy();
  });

  it('rejects unsafe jobUrl protocols like javascript:', async () => {
    const { agent } = await registerAndAuthenticate();
    const res = await agent.post('/api/v1/applications').send({
      company: 'Acme',
      position: 'Engineer',
      status: 'WISHLIST',
      jobUrl: 'javascript:alert(1)',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.fields.jobUrl).toBeTruthy();
  });

  it('rejects submitted application without appliedAt and rejects future appliedAt', async () => {
    const { agent } = await registerAndAuthenticate();

    const missingDate = await agent.post('/api/v1/applications').send({
      company: 'Acme',
      position: 'Engineer',
      status: 'APPLIED',
    });
    expect(missingDate.status).toBe(400);
    expect(missingDate.body.error.fields.appliedAt).toBeTruthy();

    const futureDate = await agent.post('/api/v1/applications').send({
      company: 'Acme',
      position: 'Engineer',
      status: 'APPLIED',
      appliedAt: daysAhead(3),
    });
    expect(futureDate.status).toBe(400);
    expect(futureDate.body.error.fields.appliedAt).toBeTruthy();
  });

  it('retrieves, updates partially without overwriting omitted fields, updates status, and deletes', async () => {
    const { agent } = await registerAndAuthenticate();

    const created = await agent.post('/api/v1/applications').send({
      company: 'Linear',
      position: 'Product Engineer',
      status: 'WISHLIST',
      location: 'Remote',
      workMode: 'REMOTE',
      notes: 'Keep this note intact.',
    });
    const id = created.body.data.id;

    // Fetch single
    const single = await agent.get(`/api/v1/applications/${id}`);
    expect(single.status).toBe(200);
    expect(single.body.data.company).toBe('Linear');

    // Partial PATCH should preserve notes and workMode
    const patched = await agent.patch(`/api/v1/applications/${id}`).send({
      salary: '$130k',
    });
    expect(patched.status).toBe(200);
    expect(patched.body.data.salary).toBe('$130k');
    expect(patched.body.data.notes).toBe('Keep this note intact.');
    expect(patched.body.data.workMode).toBe('REMOTE');

    // Status update from undated WISHLIST -> INTERVIEW should populate appliedAt = today
    const statusRes = await agent
      .patch(`/api/v1/applications/${id}/status`)
      .send({ status: 'INTERVIEW' });
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.status).toBe('INTERVIEW');
    expect(statusRes.body.data.appliedAt).toBe(today);

    // Explicit clearing of appliedAt while active must be rejected
    const invalidClear = await agent
      .patch(`/api/v1/applications/${id}`)
      .send({ appliedAt: null });
    expect(invalidClear.status).toBe(400);
    expect(invalidClear.body.error.fields.appliedAt).toBeTruthy();

    // Delete and confirm persistence
    const delRes = await agent.delete(`/api/v1/applications/${id}`);
    expect(delRes.status).toBe(200);

    const afterDelete = await agent.get(`/api/v1/applications/${id}`);
    expect(afterDelete.status).toBe(404);
  });

  it('returns 400 for malformed application IDs', async () => {
    const { agent } = await registerAndAuthenticate();
    const res = await agent.get('/api/v1/applications/not-a-valid-object-id');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('supports search, combined filters, pagination, and safe regex escaping', async () => {
    const { agent } = await registerAndAuthenticate();

    await Promise.all([
      agent.post('/api/v1/applications').send({
        company: 'C++ Studio (HQ)',
        position: 'Backend Developer',
        status: 'APPLIED',
        workMode: 'REMOTE',
        appliedAt: daysAgo(1),
      }),
      agent.post('/api/v1/applications').send({
        company: 'Vercel',
        position: 'Frontend Developer',
        status: 'APPLIED',
        workMode: 'REMOTE',
        appliedAt: daysAgo(2),
      }),
      agent.post('/api/v1/applications').send({
        company: 'Stripe',
        position: 'Systems Engineer',
        status: 'INTERVIEW',
        workMode: 'HYBRID',
        appliedAt: daysAgo(3),
      }),
    ]);

    // Special regex characters must not crash or match unintended rows
    const plusSearch = await agent.get('/api/v1/applications').query({ search: 'C++' });
    expect(plusSearch.status).toBe(200);
    expect(plusSearch.body.data).toHaveLength(1);
    expect(plusSearch.body.data[0].company).toBe('C++ Studio (HQ)');

    const parenSearch = await agent.get('/api/v1/applications').query({ search: 'Studio (HQ)' });
    expect(parenSearch.status).toBe(200);
    expect(parenSearch.body.data).toHaveLength(1);
    expect(parenSearch.body.data[0].company).toBe('C++ Studio (HQ)');

    // Combined filter + pagination
    const filtered = await agent.get('/api/v1/applications').query({
      search: 'developer',
      status: 'APPLIED',
      workMode: 'REMOTE',
      page: 1,
      limit: 1,
      sortBy: 'appliedAt',
      sortOrder: 'desc',
    });
    expect(filtered.status).toBe(200);
    expect(filtered.body.data).toHaveLength(1);
    expect(filtered.body.pagination).toEqual({
      page: 1,
      limit: 1,
      total: 2,
      totalPages: 2,
    });

    // Invalid pagination rejected
    const badPage = await agent.get('/api/v1/applications').query({ page: 0 });
    expect(badPage.status).toBe(400);

    const badLimit = await agent.get('/api/v1/applications').query({ limit: 500 });
    expect(badLimit.status).toBe(400);
  });

  it('enforces strict user isolation across CRUD, board, follow-ups, dashboard, and CSV export', async () => {
    const userA = await registerAndAuthenticate({ email: 'alice@example.com', name: 'Alice' });
    const userB = await registerAndAuthenticate({ email: 'bob@example.com', name: 'Bob' });

    const createdA = await userA.agent.post('/api/v1/applications').send({
      company: 'SecretCorp',
      position: 'Staff Engineer',
      status: 'INTERVIEW',
      appliedAt: daysAgo(4),
      followUpAt: daysAhead(1),
    });
    const appAId = createdA.body.data.id;

    // User B cannot read, update, change status, or delete User A's application
    expect((await userB.agent.get(`/api/v1/applications/${appAId}`)).status).toBe(404);
    expect(
      (await userB.agent.patch(`/api/v1/applications/${appAId}`).send({ company: 'Hacked' })).status
    ).toBe(404);
    expect(
      (await userB.agent.patch(`/api/v1/applications/${appAId}/status`).send({ status: 'OFFER' }))
        .status
    ).toBe(404);
    expect((await userB.agent.delete(`/api/v1/applications/${appAId}`)).status).toBe(404);

    // User B's list, board, follow-ups, dashboard, and CSV must exclude User A's data
    const listB = await userB.agent.get('/api/v1/applications');
    expect(listB.body.data).toHaveLength(0);

    const boardB = await userB.agent.get('/api/v1/applications/board');
    expect(boardB.body.data.total).toBe(0);

    const followUpsB = await userB.agent.get('/api/v1/applications/follow-ups');
    expect(followUpsB.body.data.counts.total).toBe(0);

    const dashB = await userB.agent.get('/api/v1/dashboard/summary');
    expect(dashB.body.data.totalApplications).toBe(0);

    const csvB = await userB.agent.get('/api/v1/applications/export');
    expect(csvB.status).toBe(200);
    expect(csvB.text).not.toContain('SecretCorp');
  });

  it('exports RFC-4180 escaped CSV protected against formula injection', async () => {
    const { agent } = await registerAndAuthenticate();

    await agent.post('/api/v1/applications').send({
      company: '=HYPERLINK("http://evil.example","Click")',
      position: 'Engineer, "Full Stack"',
      status: 'WISHLIST',
      notes: 'Line 1\nLine 2',
    });

    const res = await agent.get('/api/v1/applications/export');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/csv/);
    expect(res.headers['content-disposition']).toMatch(
      /attachment; filename="applyflow-applications-\d{4}-\d{2}-\d{2}\.csv"/
    );
    // Formula prefix must be neutralized with leading single quote
    expect(res.text).toContain("'=HYPERLINK");
    expect(res.text).toContain('"Engineer, ""Full Stack"""');
    expect(res.text).toContain('"Line 1\nLine 2"');
  });
});
