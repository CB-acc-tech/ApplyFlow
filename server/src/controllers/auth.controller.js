import * as authService from '../services/auth.service.js';
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  getClearCookieOptions,
} from '../utils/generateToken.js';

export async function register(req, res) {
  const { user, token } = await authService.registerUser(req.body);
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

  return res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: { user },
  });
}

export async function login(req, res) {
  const { user, token } = await authService.loginUser(req.body);
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

  return res.status(200).json({
    success: true,
    message: 'Signed in successfully.',
    data: { user },
  });
}

export async function logout(_req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, getClearCookieOptions());

  return res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  });
}

export async function me(req, res) {
  return res.status(200).json({
    success: true,
    data: { user: req.user.toJSON() },
  });
}
