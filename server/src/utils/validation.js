import { badRequest } from './http.js';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function readString(value, {
  field = 'value', min = 1, max = 255, required = true, trim = true,
} = {}) {
  const text = typeof value === 'string' ? (trim ? value.trim() : value) : '';
  if (!text) {
    if (required) throw badRequest(`${field} is required.`, { field });
    return '';
  }
  if (text.length < min) throw badRequest(`${field} must be at least ${min} characters.`, { field });
  if (text.length > max) throw badRequest(`${field} must be at most ${max} characters.`, { field });
  return text;
}

export function readEmail(value, field = 'Email') {
  const email = readString(value, { field, max: 190 }).toLowerCase();
  if (!EMAIL_RE.test(email)) throw badRequest(`${field} must be a valid email address.`, { field });
  return email;
}

export function readNumber(value, {
  field = 'value', min = -Infinity, max = Infinity, required = true, integer = false, defaultValue = null,
} = {}) {
  if (value === '' || value === null || value === undefined) {
    if (required) throw badRequest(`${field} is required.`, { field });
    return defaultValue;
  }
  const number = Number(value);
  if (!Number.isFinite(number)) throw badRequest(`${field} must be a number.`, { field });
  if (integer && !Number.isInteger(number)) throw badRequest(`${field} must be a whole number.`, { field });
  if (number < min || number > max) {
    throw badRequest(`${field} must be between ${min} and ${max}.`, { field });
  }
  return number;
}

export function readEnum(value, allowed, field = 'value', { required = true, defaultValue = null } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw badRequest(`${field} is required.`, { field });
    return defaultValue;
  }
  if (!allowed.includes(value)) {
    throw badRequest(`${field} must be one of: ${allowed.join(', ')}.`, { field });
  }
  return value;
}

export function readStringArray(value, {
  field = 'items', max = 20, allowed = null, itemMax = 100,
} = {}) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw badRequest(`${field} must be an array.`, { field });
  const cleaned = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const text = item.trim();
    if (!text) continue;
    if (text.length > itemMax) throw badRequest(`${field} contains an item that is too long.`, { field });
    if (allowed && !allowed.includes(text)) throw badRequest(`Unknown ${field} value: ${text}.`, { field });
    if (!cleaned.includes(text)) cleaned.push(text);
  }
  if (cleaned.length > max) throw badRequest(`${field} can contain at most ${max} items.`, { field });
  return cleaned;
}

export function readBoolean(value, defaultValue = false) {
  if (value === undefined || value === null || value === '') return defaultValue;
  if (typeof value === 'boolean') return value;
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
}

export function pagination(query, { defaultLimit = 12, maxLimit = 60 } = {}) {
  const page = Math.max(1, Math.floor(readNumber(query.page, {
    field: 'page', min: 1, max: 10000, required: false, integer: true, defaultValue: 1,
  })));
  const limit = Math.min(maxLimit, Math.floor(readNumber(query.limit, {
    field: 'limit', min: 1, max: maxLimit, required: false, integer: true, defaultValue: defaultLimit,
  })));
  return { page, limit, offset: (page - 1) * limit };
}

export function escapeLike(value) {
  return String(value ?? '').replace(/[\\%_]/g, (char) => `\\${char}`);
}

export function readSlugList(value, { field = 'slugs', max = 3 } = {}) {
  const list = Array.isArray(value) ? value : String(value ?? '').split(',');
  const slugs = list
    .map((item) => String(item).trim().toLowerCase())
    .filter(Boolean);
  for (const slug of slugs) {
    if (!SLUG_RE.test(slug)) throw badRequest(`Invalid ${field} value: ${slug}.`, { field });
  }
  const unique = [...new Set(slugs)];
  if (unique.length > max) throw badRequest(`Select at most ${max} careers.`, { field });
  return unique;
}

export function readDate(value, field = 'date') {
  const text = readString(value, { field, max: 30, required: false });
  if (!text) return null;
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) throw badRequest(`${field} must be a valid date.`, { field });
  return date;
}
