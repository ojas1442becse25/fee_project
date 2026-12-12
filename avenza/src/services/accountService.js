const encoder = new TextEncoder();
const iterations = 600_000;
const HEX_RE = /^[0-9a-f]+$/i;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getCrypto() {
  if (!globalThis.crypto?.subtle) throw new Error('Demo sign-in requires HTTPS or localhost.');
  return globalThis.crypto;
}

function toHex(bytes) {
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function fromHex(value) {
  if (typeof value !== 'string' || value.length % 2 !== 0 || !HEX_RE.test(value)) {
    return null;
  }
  return Uint8Array.from(value.match(/../g), (byte) => Number.parseInt(byte, 16));
}

export async function getEmailKey(email) {
  if (typeof email !== 'string' || !email.trim()) {
    throw new Error('Please enter a valid email address.');
  }
  const normalized = email.trim().toLowerCase();
  return toHex(await getCrypto().subtle.digest('SHA-256', encoder.encode(normalized)));
}

export async function createCredential(password, salt) {
  const crypto = getCrypto();
  const passwordBytes = encoder.encode(String(password ?? ''));
  const saltBytes = salt ?? crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', passwordBytes, 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations },
    key,
    256
  );
  return { salt: toHex(saltBytes), verifier: toHex(bits) };
}

export async function verifyPassword(password, credential) {
  if (typeof password !== 'string' || !credential || typeof credential !== 'object') {
    return false;
  }

  if (typeof credential.legacyHash === 'string') {
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
      hash = (Math.imul(31, hash) + password.charCodeAt(i)) | 0;
    }
    return hash.toString(36) === credential.legacyHash;
  }

  if (typeof credential.salt !== 'string' || typeof credential.verifier !== 'string') {
    return false;
  }

  const salt = fromHex(credential.salt);
  const expected = fromHex(credential.verifier);
  if (!salt || !expected || expected.length === 0) return false;

  try {
    const { verifier } = await createCredential(password, salt);
    const actual = fromHex(verifier);
    if (!actual || actual.length !== expected.length) return false;
    let difference = 0;
    for (let i = 0; i < expected.length; i++) {
      difference |= actual[i] ^ expected[i];
    }
    return difference === 0;
  } catch {
    return false;
  }
}
