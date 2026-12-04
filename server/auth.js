const { createHash, randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');

const scryptAsync = promisify(scrypt);
const scryptOptions = { N: 2 ** 17, r: 8, p: 1, maxmem: 192 * 1024 * 1024 };
const sessionLifetime = 30 * 24 * 60 * 60 * 1000;
const dummySalt = randomBytes(16);
const dummyHash = Buffer.alloc(64);

function parseCredentials(body) {
  if (typeof body.username !== 'string' || typeof body.password !== 'string') return null;
  const username = body.username.trim().normalize('NFC').toLowerCase().normalize('NFC');
  const usernameLength = Array.from(username).length;
  const passwordLength = Array.from(body.password).length;
  if (usernameLength < 3 || usernameLength > 32 || !/^[\p{Script=Latin}\p{Script=Cyrillic}0-9._-]+$/u.test(username)
    || !/[\p{L}0-9]/u.test(username) || !body.password.isWellFormed() || passwordLength < 8 || passwordLength > 128) return null;
  return { username, password: body.password };
}

function derivePassword(password, salt) {
  return scryptAsync(password, salt, 64, scryptOptions);
}

async function hashPassword(password) {
  const salt = randomBytes(16);
  return { salt, hash: await derivePassword(password, salt) };
}

async function verifyPassword(password, account) {
  const actual = await derivePassword(password, account?.password_salt ?? dummySalt);
  const matches = timingSafeEqual(actual, account?.password_hash ?? dummyHash);
  return Boolean(account && matches);
}

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function newSession() {
  const token = randomBytes(32).toString('base64url');
  return { token, hash: hashToken(token), expiresAt: Date.now() + sessionLifetime };
}

function getTokenHash(authorization) {
  const token = /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(authorization ?? '')?.[1];
  return token ? hashToken(token) : null;
}

function createAuthLimiter() {
  const attempts = new Map();
  const windowSize = 60 * 1000;
  let windowStart = Date.now();
  let active = 0;

  return {
    take(address) {
      const now = Date.now();
      if (now - windowStart >= windowSize) {
        attempts.clear();
        windowStart = now;
      }

      const count = attempts.get(address) ?? 0;
      if (count >= 20) return Math.max(1, Math.ceil((windowSize - (now - windowStart)) / 1000));
      if (active >= 2 || (count === 0 && attempts.size >= 10000)) return 1;

      attempts.set(address, count + 1);
      active += 1;
      return 0;
    },
    release() {
      active -= 1;
    },
  };
}

module.exports = { createAuthLimiter, getTokenHash, hashPassword, newSession, parseCredentials, verifyPassword };
