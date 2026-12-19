import crypto from 'crypto';

const COOKIE_NAME = 'quickeee_store';
const SECRET =
  process.env.SESSION_SECRET || 'quickeee-aero-drift-dev-signing-secret-v1';

function sign(payloadB64) {
  return crypto
    .createHmac('sha256', SECRET)
    .update(payloadB64)
    .digest('base64url');
}

export function encodeStoreCookie(state) {
  const payloadB64 = Buffer.from(JSON.stringify(state), 'utf8').toString('base64url');
  const sig = sign(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function decodeStoreCookie(rawValue) {
  if (!rawValue || typeof rawValue !== 'string') return null;
  const dotIdx = rawValue.indexOf('.');
  if (dotIdx <= 0) return null;

  const payloadB64 = rawValue.slice(0, dotIdx);
  const sig = rawValue.slice(dotIdx + 1);
  const expectedSig = sign(payloadB64);

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

export { COOKIE_NAME };
