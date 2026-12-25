'use strict';

/**
 * Safely change the administrator password.
 *
 * The new password is read from a hidden prompt (never a command-line argument,
 * never echoed to the terminal), validated to at least 12 characters, hashed
 * with the same bcrypt cost as registration (12 rounds), and used to update ONLY
 * the administrator account whose email matches ADMIN_EMAIL in the current .env.
 *
 * It acts on whichever database the current .env points at (DB_* or
 * DATABASE_URL). It prints a single confirmation line and never prints the
 * password, the hash or any other secret.
 *
 * Usage: npm run admin:set-password
 */

const bcrypt = require('bcrypt');
const config = require('../src/config/env');
const { pool } = require('../src/db/pool');

const MIN_LENGTH = 12;

/** Read a line from the terminal without echoing what is typed. */
function promptHidden(promptText) {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    if (!stdin.isTTY) {
      reject(new Error('This command needs an interactive terminal for hidden input. Run it directly in a terminal.'));
      return;
    }

    process.stdout.write(promptText);
    const wasRaw = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    let value = '';
    const onData = (chunk) => {
      for (const ch of chunk) {
        const code = ch.charCodeAt(0);
        if (ch === '\n' || ch === '\r' || code === 4) {
          stdin.removeListener('data', onData);
          stdin.setRawMode(wasRaw);
          stdin.pause();
          process.stdout.write('\n');
          resolve(value);
          return;
        }
        if (code === 3) {
          stdin.removeListener('data', onData);
          stdin.setRawMode(wasRaw);
          process.stdout.write('\n');
          process.exit(130);
        }
        if (code === 8 || code === 127) {
          value = value.slice(0, -1);
          continue;
        }
        if (code >= 32) value += ch;
      }
    };

    stdin.on('data', onData);
  });
}

async function main() {
  const email = config.adminEmail;
  if (!email) {
    console.error('ADMIN_EMAIL is not set. Set it in .env and try again.');
    process.exitCode = 1;
    return;
  }

  const password = await promptHidden(`New password for ${email}: `);
  const confirm = await promptHidden('Confirm new password: ');

  if (password.length < MIN_LENGTH) {
    console.error(`Password must be at least ${MIN_LENGTH} characters. Nothing was changed.`);
    process.exitCode = 1;
    return;
  }
  if (password !== confirm) {
    console.error('Passwords do not match. Nothing was changed.');
    process.exitCode = 1;
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const [result] = await pool.query(
    "UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE email = ? AND role = 'admin'",
    [passwordHash, email]
  );

  if (result.affectedRows === 0) {
    console.error(`No administrator account found for ${email}. Nothing was changed.`);
    process.exitCode = 1;
    return;
  }

  console.log(`Admin password updated for ${email}`);
}

main()
  .catch((err) => {
    console.error('Failed to update the admin password:', err.message);
    process.exitCode = 1;
  })
  .finally(() => {
    pool.end().catch(() => {});
  });
