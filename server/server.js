const { randomUUID } = require('node:crypto');
const { createServer } = require('node:http');
const { join, resolve } = require('node:path');
const { createAuthLimiter, getTokenHash, hashPassword, newSession, parseCredentials, verifyPassword } = require('./auth');
const { openDatabase } = require('./database');

const { RequestError } = require('./request-error');
const { MAX_IMAGE_CHARS, reservePhotoSlot, recognizePhoto } = require('./food-photo');

const host = '127.0.0.1';
const portText = process.env.PORT ?? '3000';
const port = Number(portText);
const dbPath = resolve(process.env.DB_PATH || join(__dirname, 'data', 'time2change.sqlite'));
const allowedOrigins = new Set((process.env.ALLOWED_ORIGINS ?? '').split(',').map((part) => part.trim()).filter(Boolean));
const authLimit = createAuthLimiter();
const routes = new Map([
  ['/health', ['GET', 'HEAD']],
  ['/api/v1/auth/register', ['POST']],
  ['/api/v1/auth/login', ['POST']],
  ['/api/v1/auth/logout', ['POST']],
  ['/api/v1/sync', ['GET', 'PUT']],
  ['/api/v1/nutrition/photo', ['POST']],
]);

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(payload));
}

function sendNoContent(response) {
  response.writeHead(204, { 'Cache-Control': 'no-store' }).end();
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

async function readJson(request, maxBytes) {
  const mediaType = request.headers['content-type']?.split(';', 1)[0].trim().toLowerCase();
  if (mediaType !== 'application/json') throw new RequestError(415, 'json_required');
  if (Number(request.headers['content-length']) > maxBytes) throw new RequestError(413, 'body_too_large');

  let bytes = 0;
  const chunks = [];
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length;
    if (bytes > maxBytes) throw new RequestError(413, 'body_too_large');
    chunks.push(chunk);
  }

  let body;
  try {
    body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks, bytes)));
  } catch {
    throw new RequestError(400, 'invalid_json');
  }
  if (!isObject(body)) throw new RequestError(400, 'invalid_json');
  return body;
}

async function authenticate(db, pathname, request, response) {
  const credentials = parseCredentials(await readJson(request, 4096));
  if (!credentials) throw new RequestError(400, 'invalid_credentials');

  const retryAfter = authLimit.take(request.socket.remoteAddress);
  if (retryAfter) {
    response.setHeader('Retry-After', retryAfter);
    throw new RequestError(429, 'rate_limited');
  }

  try {
    const { username, password } = credentials;
    if (pathname === '/api/v1/auth/register') {
      const { salt, hash } = await hashPassword(password);
      const session = newSession();
      const accountId = randomUUID();
      if (!db.register(accountId, username, salt, hash, session)) throw new RequestError(409, 'username_taken');
      sendJson(response, 201, { token: session.token, username, accountId });
      return;
    }

    const account = db.findAccount(username);
    if (!await verifyPassword(password, account)) throw new RequestError(401, 'invalid_credentials');
    const session = newSession();
    db.saveSession(account.id, session);
    sendJson(response, 200, { token: session.token, username: account.username, accountId: account.public_id });
  } finally {
    authLimit.release();
  }
}

function requireSession(db, tokenHash) {
  const session = tokenHash && db.findSession(tokenHash);
  if (!session) throw new RequestError(401, 'unauthorized');
  return session.account_id;
}

async function handleRequest(db, request, response) {
  const pathname = request.url?.split('?', 1)[0];
  const methods = routes.get(pathname);
  if (!methods) throw new RequestError(404, 'not_found');

  const origin = request.headers.origin;
  response.setHeader('Vary', 'Origin');
  if (origin && allowedOrigins.has(origin)) {
    response.setHeader('Access-Control-Allow-Origin', origin);
  }
  if (request.method === 'OPTIONS' && origin && allowedOrigins.has(origin)) {
    response.setHeader('Access-Control-Allow-Methods', methods.join(', '));
    response.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    sendNoContent(response);
    return;
  }
  if (!methods.includes(request.method)) {
    response.setHeader('Allow', methods.join(', '));
    throw new RequestError(405, 'method_not_allowed');
  }
  if (origin && pathname !== '/health' && !allowedOrigins.has(origin)) {
    throw new RequestError(403, 'origin_not_allowed');
  }
  if (pathname === '/health') {
    sendJson(response, 200, { status: 'ok' });
    return;
  }

  if (pathname === '/api/v1/auth/register' || pathname === '/api/v1/auth/login') {
    await authenticate(db, pathname, request, response);
    return;
  }

  const tokenHash = getTokenHash(request.headers.authorization);
  const accountId = requireSession(db, tokenHash);
  if (pathname === '/api/v1/auth/logout') {
    db.deleteSession(tokenHash);
    sendNoContent(response);
    return;
  }
  if (pathname === '/api/v1/nutrition/photo') {
    if (!process.env.OPENAI_API_KEY?.trim()) throw new RequestError(503, 'photo_not_configured');
    const release = reservePhotoSlot(accountId);
    const controller = new AbortController();
    const onClose = () => controller.abort();
    response.once('close', onClose);
    try {
      const body = await readJson(request, MAX_IMAGE_CHARS + 1024);
      requireSession(db, tokenHash);
      const result = await recognizePhoto(body, controller.signal);
      sendJson(response, 200, result);
    } finally {
      response.off('close', onClose);
      release();
    }
    return;
  }
  if (request.method === 'GET') {
    sendJson(response, 200, db.readSnapshot(accountId));
    return;
  }

  const { baseRevision, data } = await readJson(request, 2 * 1024 * 1024);
  if (!Number.isSafeInteger(baseRevision) || baseRevision < 0 || baseRevision >= Number.MAX_SAFE_INTEGER || !isObject(data)) {
    throw new RequestError(400, 'invalid_snapshot');
  }
  let serializedData;
  try {
    serializedData = JSON.stringify(data);
  } catch {
    throw new RequestError(400, 'invalid_snapshot');
  }
  requireSession(db, tokenHash);
  const result = db.writeSnapshot(accountId, baseRevision, serializedData);
  if (!result) throw new RequestError(409, 'revision_conflict');
  sendJson(response, 200, result);
}

if (!/^\d+$/.test(portText) || port > 65535) {
  console.error('PORT must be an integer from 0 to 65535.');
  process.exitCode = 1;
} else {
  try {
    startServer();
  } catch {
    console.error('Server failed to open the database.');
    process.exitCode = 1;
  }
}

function startServer() {
  const db = openDatabase(dbPath);
  const server = createServer({ headersTimeout: 10_000, requestTimeout: 25_000, connectionsCheckingInterval: 1000 }, (request, response) => {
    handleRequest(db, request, response).catch((error) => {
      if (request.aborted || response.destroyed) return;
      if (!request.complete) {
        response.setHeader('Connection', 'close');
        request.resume();
      }
      if (error instanceof RequestError) {
        sendJson(response, error.status, { error: error.message });
      } else {
        console.error('Server request failed.');
        sendJson(response, 500, { error: 'internal_error' });
      }
    });
  });
  server.once('error', (error) => {
    console.error(`Server failed to start (${error.code ?? 'unknown error'}).`);
    db.close();
    process.exitCode = 1;
  });
  server.listen(port, host, () => {
    console.log(`Time2change server listening at http://${host}:${server.address().port}`);
    const close = () => server.close(() => db.close());
    process.once('SIGINT', close);
    process.once('SIGTERM', close);
  });
}
