import * as authService from '../services/authService.js';
import * as profileService from '../services/profileService.js';
import { clearAuthCookie, setAuthCookie } from '../middleware/auth.js';
import { unauthorized } from '../utils/http.js';

export async function register(req, res) {
  const { user, token } = await authService.register(req.body);
  setAuthCookie(res, token);
  const data = await profileService.getProfile(user.id);
  res.status(201).json({ user: data.user, profile: data.profile });
}

export async function login(req, res) {
  const { user, token } = await authService.login(req.body);
  setAuthCookie(res, token);
  const data = await profileService.getProfile(user.id);
  res.json({ user: data.user, profile: data.profile });
}

export async function logout(req, res) {
  clearAuthCookie(res);
  res.json({ signedOut: true });
}

export async function me(req, res) {
  if (!req.user) throw unauthorized();
  const data = await profileService.getProfile(req.user.id);
  res.json(data);
}
