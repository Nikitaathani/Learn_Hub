'use strict';

/**
 * Write a SQL backup of the database configured in the current .env to
 * backups/learnhub-<date>.sql.
 *
 * It first tries the `mysqldump` client; if that binary is not installed it
 * falls back to a dependency-free Node dumper that reconstructs the schema and
 * data from the live connection. The database password is passed to mysqldump
 * through the MYSQL_PWD environment variable (never on the command line) and is
 * never printed, logged or written to the backup file.
 *
 * Usage: npm run backup:db
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const config = require('../src/config/env');

const PROJECT_ROOT = path.resolve(__dirname, '../../');
const BACKUPS_DIR = path.join(PROJECT_ROOT, 'backups');

/** Render a JavaScript value as a safe SQL literal. */
function sqlValue(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'NULL';
  if (typeof value === 'bigint') return value.toString();
  if (typeof value === 'boolean') return value ? '1' : '0';
  if (Buffer.isBuffer(value)) return `X'${value.toString('hex')}'`;
  if (value instanceof Date) return `'${value.toISOString().slice(0, 19).replace('T', ' ')}'`;
  const escaped = String(value)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\0/g, '\\0')
    .replace(/\x1a/g, '\\Z');
  return `'${escaped}'`;
}

/** Dump using the mysqldump client. Rejects with { unavailable: true } if missing. */
function runMysqldump(outFile) {
  return new Promise((resolve, reject) => {
    const args = [
      '-h', config.db.host,
      '-P', String(config.db.port),
      '-u', config.db.user,
      '--single-transaction',
      '--routines',
      '--triggers',
      '--add-drop-table',
      '--default-character-set=utf8mb4',
      config.db.database
    ];
    if (config.db.ssl) args.push('--ssl-mode=REQUIRED');

    let child;
    try {
      child = spawn('mysqldump', args, {
        // MYSQL_PWD keeps the password out of the process arguments (and out of
        // any logs); it is never echoed by this script.
        env: { ...process.env, MYSQL_PWD: config.db.password || '' },
        stdio: ['ignore', 'pipe', 'pipe']
      });
    } catch (err) {
      reject(err);
      return;
    }

    const out = fs.createWriteStream(outFile);
    let stderr = '';
    let settled = false;
    const fail = (payload) => {
      if (settled) return;
      settled = true;
      child.kill();
      out.destroy();
      reject(payload);
    };

    child.on('error', (err) => {
      if (err.code === 'ENOENT') fail({ unavailable: true });
      else fail({ error: err });
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    child.stdout.pipe(out, { end: false });
    out.on('error', (err) => fail({ error: err }));

    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      if (code === 0) {
        out.end(() => resolve({ method: 'mysqldump' }));
      } else {
        const firstLine = stderr.trim().split('\n')[0] || '';
        reject({ error: new Error(`mysqldump exited with code ${code}${firstLine ? `: ${firstLine}` : ''}`) });
      }
    });
  });
}

/** Dependency-free fallback: rebuild schema + rows through the live connection. */
async function runNodeFallback(outFile) {
  const { pool } = require('../src/db/pool');
  const out = fs.createWriteStream(outFile);
  const write = (chunk) => new Promise((resolve, reject) => out.write(chunk, (err) => (err ? reject(err) : resolve())));

  try {
    await write('-- LearnHub database backup (built-in Node dumper; mysqldump unavailable)\n');
    await write(`-- Database: ${config.db.database}\n`);
    await write(`-- Generated: ${new Date().toISOString()}\n\n`);
    await write('SET NAMES utf8mb4;\n');
    await write('SET FOREIGN_KEY_CHECKS=0;\n\n');

    const [tables] = await pool.query(
      "SELECT table_name AS name FROM information_schema.tables WHERE table_schema = ? AND table_type = 'BASE TABLE' ORDER BY table_name",
      [config.db.database]
    );

    for (const { name } of tables) {
      const [createRows] = await pool.query(`SHOW CREATE TABLE \`${name}\``);
      const createSql = createRows[0] && (createRows[0]['Create Table'] || createRows[0]['Create View']);
      await write(`DROP TABLE IF EXISTS \`${name}\`;\n`);
      if (createSql) await write(`${createSql};\n\n`);

      const [rows] = await pool.query(`SELECT * FROM \`${name}\``);
      if (rows.length > 0) {
        const cols = Object.keys(rows[0]);
        const colList = cols.map((c) => `\`${c}\``).join(', ');
        const CHUNK = 200;
        for (let i = 0; i < rows.length; i += CHUNK) {
          const values = rows
            .slice(i, i + CHUNK)
            .map((row) => `(${cols.map((c) => sqlValue(row[c])).join(', ')})`)
            .join(',\n');
          await write(`INSERT INTO \`${name}\` (${colList}) VALUES\n${values};\n`);
        }
        await write('\n');
      }
    }

    await write('SET FOREIGN_KEY_CHECKS=1;\n');
    await new Promise((resolve, reject) => out.end((err) => (err ? reject(err) : resolve())));
    return { method: 'built-in dumper' };
  } finally {
    await pool.end().catch(() => {});
  }
}

async function main() {
  if (!config.db.database) {
    throw new Error('No database is configured. Set DB_NAME (or DATABASE_URL) in .env.');
  }

  fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  const date = new Date().toISOString().slice(0, 10);
  const outFile = path.join(BACKUPS_DIR, `learnhub-${date}.sql`);

  let result;
  try {
    result = await runMysqldump(outFile);
  } catch (err) {
    if (err && err.unavailable) {
      console.log('mysqldump is not available; using the built-in Node dumper instead.');
      result = await runNodeFallback(outFile);
    } else {
      // Do not leave a half-written file behind.
      try { fs.unlinkSync(outFile); } catch (e) { /* ignore */ }
      throw (err && err.error) || err;
    }
  }

  const rel = path.relative(PROJECT_ROOT, outFile).replace(/\\/g, '/');
  console.log(`Backup written to ${rel} (via ${result.method}).`);
}

main().catch((err) => {
  console.error('Backup failed:', err.message);
  process.exitCode = 1;
});
