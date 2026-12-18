const Database = require('better-sqlite3');
const config = require('../config/env');

const db = new Database(config.databasePath);

// Enable WAL mode for high concurrency and performance
db.pragma('journal_mode = WAL');

// Enforce foreign key constraints
db.pragma('foreign_keys = ON');

module.exports = db;
