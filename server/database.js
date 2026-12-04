const { closeSync, mkdirSync, openSync } = require('node:fs');
const { dirname } = require('node:path');
const { DatabaseSync } = require('node:sqlite');

function openDatabase(path) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  closeSync(openSync(path, 'a', 0o600));
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY,
      public_id TEXT NOT NULL UNIQUE,
      username TEXT NOT NULL UNIQUE,
      password_salt BLOB NOT NULL,
      password_hash BLOB NOT NULL
    ) STRICT;

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY NOT NULL,
      account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    ) STRICT;

    CREATE INDEX IF NOT EXISTS sessions_expiration ON sessions(expires_at);

    CREATE TABLE IF NOT EXISTS snapshots (
      account_id INTEGER PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
      revision INTEGER NOT NULL DEFAULT 0,
      data TEXT
    ) STRICT;
  `);

  const insertAccount = db.prepare(`
    INSERT INTO accounts (public_id, username, password_salt, password_hash) VALUES (?, ?, ?, ?)
    ON CONFLICT(username) DO NOTHING RETURNING id
  `);
  const insertSnapshot = db.prepare('INSERT INTO snapshots (account_id) VALUES (?)');
  const findAccount = db.prepare('SELECT id, public_id, username, password_salt, password_hash FROM accounts WHERE username = ?');
  const insertSession = db.prepare('INSERT INTO sessions (token_hash, account_id, expires_at) VALUES (?, ?, ?)');
  const deleteExpiredSessions = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');
  const findSession = db.prepare('SELECT account_id FROM sessions WHERE token_hash = ? AND expires_at > ?');
  const deleteSession = db.prepare('DELETE FROM sessions WHERE token_hash = ?');
  const readSnapshot = db.prepare('SELECT revision, data FROM snapshots WHERE account_id = ?');
  const writeSnapshot = db.prepare(`
    UPDATE snapshots SET revision = revision + 1, data = ?
    WHERE account_id = ? AND revision = ? RETURNING revision
  `);

  function saveSession(accountId, session) {
    deleteExpiredSessions.run(Date.now());
    insertSession.run(session.hash, accountId, session.expiresAt);
  }

  return {
    register(publicId, username, salt, hash, session) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const account = insertAccount.get(publicId, username, salt, hash);
        if (account) {
          insertSnapshot.run(account.id);
          saveSession(account.id, session);
        }
        db.exec('COMMIT');
        return Boolean(account);
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    findAccount(username) {
      return findAccount.get(username);
    },
    saveSession,
    findSession(tokenHash) {
      return findSession.get(tokenHash, Date.now());
    },
    deleteSession(tokenHash) {
      deleteSession.run(tokenHash);
    },
    readSnapshot(accountId) {
      const { revision, data } = readSnapshot.get(accountId);
      return { revision, data: data === null ? null : JSON.parse(data) };
    },
    writeSnapshot(accountId, baseRevision, data) {
      return writeSnapshot.get(data, accountId, baseRevision);
    },
    close() {
      db.close();
    },
  };
}

module.exports = { openDatabase };
