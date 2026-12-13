// Shared client-side input validation.
//
// Authentication itself is handled entirely by the Express API: passwords are
// hashed with bcrypt on the server and the session is an httpOnly cookie. No
// credential is ever created, stored or verified in the browser.
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
