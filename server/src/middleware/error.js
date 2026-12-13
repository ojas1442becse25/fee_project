import { env } from '../config/env.js';
import { HttpError } from '../utils/http.js';

export function notFoundHandler(req, _res, next) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.path}`));
}

// Centralised error handler: normalises validation, MySQL and unknown errors.
export function errorHandler(error, _req, res, _next) {
  let status = error.status ?? 500;
  let message = error.message ?? 'Unexpected server error.';
  let details = error.details ?? null;

  if (error.code === 'ER_DUP_ENTRY') {
    status = 409;
    message = 'A record with these details already exists.';
  } else if (error.code === 'ER_NO_REFERENCED_ROW_2' || error.code === 'ER_ROW_IS_REFERENCED_2') {
    status = 400;
    message = 'This operation references a record that does not exist or is still in use.';
  } else if (error.code === 'ER_CHECK_CONSTRAINT_VIOLATED' || error.sqlState === '45000') {
    status = 400;
    message = error.sqlMessage ?? message;
  } else if (error.code === 'ECONNREFUSED' || error.code === 'PROTOCOL_CONNECTION_LOST') {
    status = 503;
    message = 'The database is unavailable. Please try again shortly.';
  }

  if (status >= 500) {
    console.error('[api-error]', error);
    if (env.isProduction) message = 'Unexpected server error.';
  }

  res.status(status).json({ error: { message, status, details } });
}
