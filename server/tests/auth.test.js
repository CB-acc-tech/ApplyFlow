import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app, registerAndAuthenticate } from './helpers.js';

describe('Authentication API (/api/v1/auth)', () => {
  it('registers a new user, sets an HTTP-only cookie, and hides passwordHash', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: '  Alex Morgan  ',
      email: 'ALEX@Example.com',
      password: 'StrongPassword123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.name).toBe('Alex Morgan');
    expect(res.body.data.user.email).toBe('alex@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.user.id).toBeTruthy();

    const setCookie = res.headers['set-cookie'];
    expect(setCookie).toBeDefined();
    expect(setCookie[0]).toMatch(/applyflow_token=/);
    expect(setCookie[0]).toMatch(/HttpOnly/i);
    expect(setCookie[0]).toMatch(/SameSite=Lax/i);
  });

  it('rejects duplicate email registration regardless of letter casing', async () => {
    await registerAndAuthenticate({ email: 'dup@example.com' });

    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Second User',
      email: 'DUP@EXAMPLE.COM',
      password: 'StrongPassword123!',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('DUPLICATE_EMAIL');
  });

  it('rejects registration with invalid email format', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Alex',
      email: 'not-an-email',
      password: 'StrongPassword123!',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.fields.email).toBeTruthy();
  });

  it('rejects registration with short password', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Alex',
      email: 'short@example.com',
      password: 'short',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.fields.password).toBeTruthy();
  });

  it('logs in an existing user with valid credentials and never returns passwordHash', async () => {
    await registerAndAuthenticate({
      email: 'login@example.com',
      password: 'CorrectPassword123!',
    });

    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'LOGIN@example.com',
      password: 'CorrectPassword123!',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('login@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.headers['set-cookie']?.[0]).toMatch(/applyflow_token=/);
  });

  it('rejects login with incorrect password', async () => {
    await registerAndAuthenticate({
      email: 'wrongpw@example.com',
      password: 'CorrectPassword123!',
    });

    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'wrongpw@example.com',
      password: 'WrongPassword999!',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('retrieves the currently authenticated user via /me', async () => {
    const { agent } = await registerAndAuthenticate({ email: 'me@example.com' });
    const res = await agent.get('/api/v1/auth/me');

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('me@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it('rejects unauthenticated access to /me and protected application routes', async () => {
    const meRes = await request(app).get('/api/v1/auth/me');
    expect(meRes.status).toBe(401);

    const appsRes = await request(app).get('/api/v1/applications');
    expect(appsRes.status).toBe(401);

    const dashRes = await request(app).get('/api/v1/dashboard/summary');
    expect(dashRes.status).toBe(401);
  });

  it('rejects tampered authentication cookies', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', ['applyflow_token=invalid.jwt.token']);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('clears cookie on logout and denies subsequent /me access', async () => {
    const { agent } = await registerAndAuthenticate({ email: 'logout@example.com' });

    const logoutRes = await agent.post('/api/v1/auth/logout');
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.success).toBe(true);

    const meRes = await agent.get('/api/v1/auth/me');
    expect(meRes.status).toBe(401);
  });

  it('blocks state-changing requests from disallowed origins', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Origin', 'https://evil-attacker.example')
      .send({ email: 'a@example.com', password: 'password123' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN_ORIGIN');
  });
});
