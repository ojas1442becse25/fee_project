import bcrypt from 'bcrypt';
import { conflict, unauthorized } from '../utils/http.js';
import { readEmail, readString } from '../utils/validation.js';
import * as users from '../repositories/userRepo.js';
import { issueToken } from '../middleware/auth.js';

const BCRYPT_ROUNDS = 12;

export async function register({ name, email, password }) {
  const cleanName = readString(name, { field: 'Display name', min: 2, max: 60 });
  const cleanEmail = readEmail(email);
  const cleanPassword = validatePassword(password);

  if (await users.emailExists(cleanEmail)) {
    throw conflict('An account with this email already exists. Please sign in.');
  }

  const passwordHash = await bcrypt.hash(cleanPassword, BCRYPT_ROUNDS);
  let user;
  try {
    user = await users.createUser({ name: cleanName, email: cleanEmail, passwordHash });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw conflict('An account with this email already exists. Please sign in.');
    }
    throw error;
  }
  return { user, token: issueToken(user) };
}

export async function login({ email, password }) {
  const cleanEmail = readEmail(email);
  const cleanPassword = validatePassword(password);
  const row = await users.findByEmail(cleanEmail);
  const valid = row ? await bcrypt.compare(cleanPassword, row.password_hash) : false;
  if (!valid) throw unauthorized('The email or password is incorrect.');
  if (!row.is_active) throw unauthorized('This account has been disabled.');

  const user = {
    id: row.user_id,
    name: row.full_name,
    email: row.email,
    role: row.role_name,
  };
  return { user, token: issueToken(user) };
}

function validatePassword(value) {
  const password = readString(value, { field: 'Password', min: 8, max: 72, trim: false });
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    const error = new Error('Password must include letters and at least one number.');
    error.status = 400;
    error.details = { field: 'password' };
    throw error;
  }
  return password;
}
