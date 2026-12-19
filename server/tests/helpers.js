import request from 'supertest';
import { createApp } from '../src/app.js';

export const app = createApp();

export async function registerAndAuthenticate({
  name = 'Alex Morgan',
  email = 'alex@example.com',
  password = 'SecurePassword123!',
} = {}) {
  const agent = request.agent(app);
  const res = await agent.post('/api/v1/auth/register').send({ name, email, password });
  return { agent, res, user: res.body?.data?.user };
}
