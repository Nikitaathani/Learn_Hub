const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { pool } = require('./pool');
const { runMigrations } = require('./migrate');
const config = require('../config/env');
const { validateFileForUpload, computeFileHash } = require('../middleware/upload');
const storageService = require('../services/storageService');

const LOWERCASE_WORDS = new Set(['and', 'or', 'of', 'the', 'in', 'to', 'for', 'with', 'on', 'at', 'by', 'as']);

/**
 * Derive a readable title from a slug filename such as "01-differential-calculus-and-limits.pdf".
 */
function deriveReadableTitle(filename) {
  const base = path.basename(filename, path.extname(filename));
  const stripped = base.replace(/^\d+[-_\s]*/, '');
  const rawWords = (stripped || base).split(/[-_\s]+/).filter(Boolean);

  const formatted = rawWords.map((word, index) => {
    const lower = word.toLowerCase();
    if (index > 0 && LOWERCASE_WORDS.has(lower)) {
      return lower;
    }
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }).join(' ');

  return formatted.slice(0, 120) || 'Study Notes';
}

/**
 * Parse a semester folder name like "sem1" into integer 1..8, or null if invalid.
 */
function parseSemesterFolder(folderName) {
  const match = String(folderName || '').trim().match(/^sem([1-8])$/i);
  return match ? parseInt(match[1], 10) : null;
}

/**
 * Import study notes from notes/<semN>/<SUBJECT_CODE>/ into uploads/ and the MySQL
 * materials table. Idempotent: files whose content hash already exists are skipped.
 */
async function importNotes(options = {}) {
  await runMigrations();

  const notesRoot = options.notesRoot || path.resolve(__dirname, '../../../notes');
  const semesterFilter = options.semesterFilter ? String(options.semesterFilter).trim() : null;
  const log = options.quiet ? () => {} : console.log;

  const summary = {
    imported: 0,
    skippedDuplicate: 0,
    skippedUnknownSubject: [],
    failed: []
  };

  if (!fs.existsSync(notesRoot)) {
    throw new Error(`Notes directory not found at ${notesRoot}`);
  }

  const adminEmail = (config.adminEmail || '').trim().toLowerCase();
  const [adminRows] = await pool.query(
    "SELECT id, email FROM users WHERE LOWER(email) = ? AND role = 'admin'",
    [adminEmail]
  );
  const adminUser = adminRows[0];
  if (!adminUser) {
    throw new Error(`Admin user (${adminEmail}) not found. Run "npm run seed" first.`);
  }

  let semesterDirs;
  if (semesterFilter) {
    const semNum = parseSemesterFolder(semesterFilter);
    if (!semNum) {
      throw new Error(`Invalid semester folder "${semesterFilter}". Expected sem1 through sem8.`);
    }
    const targetDir = path.join(notesRoot, semesterFilter);
    if (!fs.existsSync(targetDir) || !fs.statSync(targetDir).isDirectory()) {
      throw new Error(`Semester folder not found: ${targetDir}`);
    }
    semesterDirs = [{ name: semesterFilter, semester: semNum, fullPath: targetDir }];
  } else {
    semesterDirs = fs.readdirSync(notesRoot, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => ({ name: d.name, semester: parseSemesterFolder(d.name), fullPath: path.join(notesRoot, d.name) }))
      .filter(d => {
        if (!d.semester) {
          log(`Skipping non-semester folder: ${d.name}`);
          return false;
        }
        return true;
      });
  }

  if (!fs.existsSync(config.uploadDir)) {
    fs.mkdirSync(config.uploadDir, { recursive: true });
  }

  for (const semDir of semesterDirs) {
    const subjectEntries = fs.readdirSync(semDir.fullPath, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const subEntry of subjectEntries) {
      const subjectCode = subEntry.name.trim();
      const [subjectRows] = await pool.query('SELECT id, code, name FROM subjects WHERE UPPER(code) = UPPER(?)', [subjectCode]);
      const subject = subjectRows[0];
      const subDirPath = path.join(semDir.fullPath, subEntry.name);

      if (!subject) {
        log(`Skipping folder "${semDir.name}/${subjectCode}": no matching subject code in database.`);
        summary.skippedUnknownSubject.push(`${semDir.name}/${subjectCode}`);
        continue;
      }

      const files = fs.readdirSync(subDirPath, { withFileTypes: true })
        .filter(f => f.isFile())
        .sort((a, b) => a.name.localeCompare(b.name));

      for (const fileEntry of files) {
        const srcPath = path.join(subDirPath, fileEntry.name);
        const relLabel = `${semDir.name}/${subjectCode}/${fileEntry.name}`;

        const validation = validateFileForUpload(srcPath, fileEntry.name);
        if (!validation.valid) {
          summary.failed.push({ file: relLabel, reason: validation.error });
          continue;
        }

        let contentHash;
        try {
          contentHash = await computeFileHash(srcPath);
        } catch (hashErr) {
          summary.failed.push({ file: relLabel, reason: `Hash failed: ${hashErr.message}` });
          continue;
        }

        const [existingRows] = await pool.query('SELECT id FROM materials WHERE content_hash = ?', [contentHash]);
        if (existingRows.length > 0) {
          summary.skippedDuplicate++;
          continue;
        }

        const destFilename = `${crypto.randomUUID()}.${validation.ext}`;

        const title = deriveReadableTitle(fileEntry.name);
        const topic = title.slice(0, 100);
        const description = `Student-prepared study notes for ${subject.name} (Semester ${semDir.semester}).`;

        try {
          // Local mode copies into uploads/; a configured bucket stores it remotely.
          await storageService.uploadFile(srcPath, destFilename, validation.mimeType);

          await pool.query(
            `INSERT INTO materials (
               title, description, subject_id, topic, semester,
               file_path, original_filename, file_size, mime_type, file_extension,
               material_type, content_hash, status, uploaded_by, reviewed_by, reviewed_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'notes', ?, 'approved', ?, ?, CURRENT_TIMESTAMP)`,
            [
              title,
              description,
              subject.id,
              topic,
              semDir.semester,
              destFilename,
              fileEntry.name,
              validation.size,
              validation.mimeType,
              validation.ext,
              contentHash,
              adminUser.id,
              adminUser.id
            ]
          );

          summary.imported++;
          log(`Imported: ${relLabel} -> "${title}"`);
        } catch (err) {
          await storageService.deleteObject(destFilename);
          summary.failed.push({ file: relLabel, reason: err.message });
        }
      }
    }
  }

  log('\n--- Notes Import Summary ---');
  log(`Imported:                ${summary.imported}`);
  log(`Skipped (duplicate):     ${summary.skippedDuplicate}`);
  log(`Skipped (unknown code):  ${summary.skippedUnknownSubject.length}${summary.skippedUnknownSubject.length ? ' (' + summary.skippedUnknownSubject.join(', ') + ')' : ''}`);
  log(`Failed:                  ${summary.failed.length}`);
  if (summary.failed.length > 0) {
    summary.failed.forEach(f => log(`  - ${f.file}: ${f.reason}`));
  }

  return summary;
}

module.exports = {
  importNotes,
  deriveReadableTitle,
  parseSemesterFolder
};

if (require.main === module) {
  const args = process.argv.slice(2).filter(a => a !== '--');
  const semesterFilter = args[0] || null;
  importNotes({ semesterFilter })
    .then(async (summary) => {
      await pool.end();
      process.exit(summary.failed.length > 0 ? 1 : 0);
    })
    .catch(async (err) => {
      console.error('Import failed:', err.message);
      await pool.end().catch(() => {});
      process.exit(1);
    });
}
