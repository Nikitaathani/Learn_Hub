const fs = require('fs');
const path = require('path');
const db = require('./connection');
const config = require('../config/env');
const { runMigrations } = require('./migrations');
const { computeFileHash, safeDeleteFile } = require('../middleware/upload');

/**
 * Safely backfill missing content_hash values, deduplicate materials by content_hash
 * (keeping the oldest record), and replace misleading "Official" titles with reference naming.
 */
async function cleanupDuplicatesAndTitles(options = {}) {
  runMigrations();
  const quiet = Boolean(options.quiet);
  const log = quiet ? () => {} : console.log;

  // 1. Backfill missing content_hash where the underlying file exists safely inside uploadDir
  const uploadRoot = path.resolve(config.uploadDir);
  const missingHashRows = db.prepare('SELECT id, file_path FROM materials WHERE content_hash IS NULL').all();
  const updateHashStmt = db.prepare('UPDATE materials SET content_hash = ? WHERE id = ?');

  let hashedCount = 0;
  for (const row of missingHashRows) {
    const safeName = path.basename(row.file_path || '');
    if (!safeName) continue;
    const absPath = path.resolve(uploadRoot, safeName);
    if (!absPath.startsWith(uploadRoot + path.sep) || !fs.existsSync(absPath)) continue;
    try {
      const hash = await computeFileHash(absPath);
      updateHashStmt.run(hash, row.id);
      hashedCount++;
    } catch (err) {
      log(`Warning: could not hash material #${row.id}: ${err.message}`);
    }
  }

  // 2. Remove duplicate records sharing the same content_hash (keep oldest by created_at, id)
  const dupGroups = db.prepare(`
    SELECT content_hash, COUNT(*) AS cnt
    FROM materials
    WHERE content_hash IS NOT NULL
    GROUP BY content_hash
    HAVING COUNT(*) > 1
  `).all();

  const rowsForHashStmt = db.prepare(`
    SELECT id, title, file_path, created_at
    FROM materials
    WHERE content_hash = ?
    ORDER BY created_at ASC, id ASC
  `);
  const countFileRefsStmt = db.prepare('SELECT COUNT(*) AS cnt FROM materials WHERE file_path = ?');
  const deleteRowStmt = db.prepare('DELETE FROM materials WHERE id = ?');

  let removedRows = 0;
  let removedFiles = 0;
  const candidateFilesToCheck = new Set();

  const dedupeTx = db.transaction(() => {
    for (const grp of dupGroups) {
      const groupRows = rowsForHashStmt.all(grp.content_hash);
      if (groupRows.length <= 1) continue;
      const keep = groupRows[0];
      const duplicates = groupRows.slice(1);

      for (const dup of duplicates) {
        deleteRowStmt.run(dup.id);
        removedRows++;
        if (dup.file_path && dup.file_path !== keep.file_path) {
          candidateFilesToCheck.add(dup.file_path);
        }
        log(`Removed duplicate material #${dup.id} ("${dup.title}"), kept oldest #${keep.id} ("${keep.title}").`);
      }
    }
  });
  dedupeTx();

  // Only remove physical files that are no longer referenced by ANY remaining DB row
  for (const relFile of candidateFilesToCheck) {
    const refs = countFileRefsStmt.get(relFile).cnt;
    if (refs === 0) {
      const safeName = path.basename(relFile);
      const absPath = path.resolve(uploadRoot, safeName);
      if (absPath.startsWith(uploadRoot + path.sep) && fs.existsSync(absPath)) {
        safeDeleteFile(absPath);
        removedFiles++;
      }
    }
  }

  // 3. Rename misleading "Official" titles to clarify reference status
  const officialRows = db.prepare("SELECT id, title FROM materials WHERE title LIKE '%Official%'").all();
  const updateTitleStmt = db.prepare("UPDATE materials SET title = ?, updated_at = datetime('now') WHERE id = ?");
  let renamedCount = 0;

  const renameTx = db.transaction(() => {
    for (const row of officialRows) {
      let nextTitle;
      if (/syllabus handbook/i.test(row.title)) {
        nextTitle = 'Syllabus Handbook (reference)';
      } else {
        nextTitle = row.title.replace(/\bOfficial\b\s*/gi, '').trim() + ' (reference)';
      }
      updateTitleStmt.run(nextTitle, row.id);
      renamedCount++;
      log(`Renamed material #${row.id}: "${row.title}" -> "${nextTitle}"`);
    }
  });
  renameTx();

  log('\n--- Duplicate & Title Cleanup Summary ---');
  log(`Backfilled hashes:   ${hashedCount}`);
  log(`Duplicates removed:  ${removedRows}`);
  log(`Orphan files swept:  ${removedFiles}`);
  log(`Titles renamed:      ${renamedCount}`);

  return { hashedCount, removedRows, removedFiles, renamedCount };
}

if (require.main === module) {
  cleanupDuplicatesAndTitles()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Cleanup failed:', err);
      process.exit(1);
    });
}

module.exports = { cleanupDuplicatesAndTitles };
