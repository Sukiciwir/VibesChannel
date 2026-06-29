/**
 * @fileoverview SQLite database initialization using better-sqlite3.
 * Creates the database file, runs schema migrations, and exports the db instance.
 * The repository pattern means this is the ONLY file that imports better-sqlite3.
 */

import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import config from '../config/config.js';
import logger from '../utils/logger.js';

// Ensure data directory exists
const dataDir = path.dirname(config.dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

/** @type {import('better-sqlite3').Database} */
let db;

/**
 * Initialize the database connection and run schema migrations.
 * @returns {import('better-sqlite3').Database}
 */
export function initDatabase() {
  if (db) return db;

  db = new Database(config.dbPath, {
    verbose: config.logLevel === 'debug' ? (msg) => logger.debug(`[DB] ${msg}`) : undefined,
  });

  // Enable WAL mode for better concurrent performance
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  runMigrations(db);
  logger.info(`[Database] Initialized at ${config.dbPath}`);
  return db;
}

/**
 * Get the active database instance.
 * Must call initDatabase() first.
 * @returns {import('better-sqlite3').Database}
 */
export function getDb() {
  if (!db) throw new Error('[Database] Not initialized. Call initDatabase() first.');
  return db;
}

/**
 * Run all schema migrations.
 * @param {import('better-sqlite3').Database} database
 */
function runMigrations(database) {
  database.exec(`
    -- ── channels ──────────────────────────────────────────────────────────────
    -- One row per managed voice/text channel per guild.
    CREATE TABLE IF NOT EXISTS channels (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id     TEXT    NOT NULL,
      channel_id   TEXT    NOT NULL UNIQUE,
      enabled      INTEGER NOT NULL DEFAULT 1,
      created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at   TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    -- ── schedules ─────────────────────────────────────────────────────────────
    -- Time-based rename entries. Multiple per channel.
    CREATE TABLE IF NOT EXISTS schedules (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      channel_id   TEXT    NOT NULL REFERENCES channels(channel_id) ON DELETE CASCADE,
      start_time   TEXT    NOT NULL,          -- HH:MM (24h)
      end_time     TEXT,                       -- HH:MM (24h), optional
      channel_name TEXT    NOT NULL,           -- Name to apply at start_time
      timezone     TEXT    NOT NULL DEFAULT 'Asia/Jakarta',
      enabled      INTEGER NOT NULL DEFAULT 1,
      created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at   TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    -- Index for fast lookup of schedules by channel
    CREATE INDEX IF NOT EXISTS idx_schedules_channel_id ON schedules(channel_id);

    -- ── settings ──────────────────────────────────────────────────────────────
    -- Global key-value store for bot settings per guild.
    CREATE TABLE IF NOT EXISTS settings (
      guild_id TEXT NOT NULL,
      key      TEXT NOT NULL,
      value    TEXT NOT NULL,
      PRIMARY KEY (guild_id, key)
    );

    -- ── rename_logs ───────────────────────────────────────────────────────────
    -- Audit log of every rename operation attempted.
    CREATE TABLE IF NOT EXISTS rename_logs (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id    TEXT    NOT NULL,
      channel_id  TEXT    NOT NULL,
      old_name    TEXT,
      new_name    TEXT    NOT NULL,
      schedule_id INTEGER,
      status      TEXT    NOT NULL, -- SUCCESS | SKIPPED | ERROR | RATE_LIMITED
      message     TEXT,
      executed_at TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    -- Index for querying recent logs per guild
    CREATE INDEX IF NOT EXISTS idx_rename_logs_guild ON rename_logs(guild_id, executed_at);
  `);

  logger.debug('[Database] Schema migrations applied.');
}

export default { initDatabase, getDb };
