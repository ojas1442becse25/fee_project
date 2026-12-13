import * as profileService from '../services/profileService.js';

export async function getProfile(req, res) {
  const data = await profileService.getProfile(req.user.id);
  res.json(data);
}

export async function updateProfile(req, res) {
  const data = await profileService.saveProfile(req.user.id, req.body);
  res.json(data);
}
