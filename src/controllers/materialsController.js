const path = require('path');
const fs = require('fs');
const db = require('../db/connection');
const config = require('../config/env');
const { uploadSingle, validateFileForUpload, computeFileHash, safeDeleteFile } = require('../middleware/upload');
const { validateCsrfToken } = require('../middleware/csrf');

function validateMaterialMetadata(body) {
  const { title, subject_id, semester, topic, description } = body || {};
  const values = {
    title: (title || '').trim(),
    subject_id: (subject_id || '').trim(),
    semester: (semester || '').trim(),
    topic: (topic || '').trim(),
    description: (description || '').trim()
  };
  const errors = {};

  if (!values.title) {
    errors.title = 'Resource title is required.';
  } else if (values.title.length < 3 || values.title.length > 120) {
    errors.title = 'Resource title must be between 3 and 120 characters.';
  }

  const parsedSubjectId = parseInt(values.subject_id, 10);
  if (!values.subject_id || isNaN(parsedSubjectId)) {
    errors.subject_id = 'Select a subject.';
  } else {
    const subject = db.prepare('SELECT id FROM subjects WHERE id = ?').get(parsedSubjectId);
    if (!subject) {
      errors.subject_id = 'The selected course subject does not exist.';
    }
  }

  const parsedSemester = parseInt(values.semester, 10);
  if (!values.semester || isNaN(parsedSemester) || parsedSemester < 1 || parsedSemester > 8) {
    errors.semester = 'Select a semester (1 to 8).';
  }

  if (!values.topic) {
    errors.topic = 'Topic or unit name is required.';
  } else if (values.topic.length < 2 || values.topic.length > 100) {
    errors.topic = 'Topic or unit name must be between 2 and 100 characters.';
  }

  if (values.description && values.description.length > 500) {
    errors.description = 'Description cannot exceed 500 characters.';
  }

  return { values, errors, parsedSubjectId, parsedSemester };
}

function getUpload(req, res) {
  if (!req.session || !req.session.user) {
    return res.redirect('/login?next=/upload');
  }

  if (!['teacher', 'admin'].includes(req.session.user.role)) {
    return res.status(403).render('pages/errors/403', {
      title: 'Access Forbidden',
      message: 'Only teachers and administrators can upload materials. Students can browse and download approved materials.'
    });
  }

  const subjects = db.prepare('SELECT id, code, name FROM subjects ORDER BY name ASC').all();

  res.render('pages/materials/upload', {
    title: 'Upload Academic Resource',
    currentPath: '/upload',
    subjects,
    maxFileSizeMb: config.maxFileSizeMb || 500,
    values: {},
    errors: {},
    error: null
  });
}

function postUpload(req, res) {
  // Defense-in-depth role check before multer writes to disk
  if (!req.session || !req.session.user) {
    if (req.xhr || req.headers['x-requested-with'] === 'XMLHttpRequest') {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    return res.redirect('/login?next=/upload');
  }

  if (!['teacher', 'admin'].includes(req.session.user.role)) {
    if (req.xhr || req.headers['x-requested-with'] === 'XMLHttpRequest') {
      return res.status(403).json({
        error: 'Only teachers and administrators can upload materials.'
      });
    }
    return res.status(403).render('pages/errors/403', {
      title: 'Access Forbidden',
      message: 'Only teachers and administrators can upload materials.'
    });
  }

  uploadSingle(req, res, async function (err) {
    const subjects = db.prepare('SELECT id, code, name FROM subjects ORDER BY name ASC').all();
    const maxFileSizeMb = config.maxFileSizeMb || 500;

    if (err) {
      if (req.file) safeDeleteFile(req.file.path);
      console.error('Multer upload error:', { code: err.code, message: err.message });
      let errorMessage = 'Could not process the uploaded file. Please try again.';
      if (err.code === 'LIMIT_FILE_SIZE') {
        errorMessage = `File is larger than ${maxFileSizeMb} MB limit.`;
      } else if (err.code === 'INVALID_FILE_TYPE') {
        errorMessage = err.message;
      } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        errorMessage = 'Only one file can be uploaded per submission.';
      }

      const { values: preservedValues } = validateMaterialMetadata(req.body);
      if (req.xhr || req.headers['x-requested-with'] === 'XMLHttpRequest') {
        return res.status(400).json({ error: errorMessage, errors: { file: errorMessage } });
      }

      return res.status(400).render('pages/materials/upload', {
        title: 'Upload Academic Resource',
        currentPath: '/upload',
        subjects,
        maxFileSizeMb,
        values: preservedValues,
        errors: { file: errorMessage },
        error: errorMessage,
        reattachNotice: true
      });
    }

    if (!validateCsrfToken(req)) {
      if (req.file) safeDeleteFile(req.file.path);
      console.warn('Upload rejected due to missing or invalid CSRF token.');
      const csrfErrorMsg = 'Your form security token expired or is missing. Please reload the page and reattach your file.';
      const { values: preservedValues } = validateMaterialMetadata(req.body);

      if (req.xhr || req.headers['x-requested-with'] === 'XMLHttpRequest') {
        return res.status(403).json({ error: csrfErrorMsg });
      }

      return res.status(403).render('pages/materials/upload', {
        title: 'Upload Academic Resource',
        currentPath: '/upload',
        subjects,
        maxFileSizeMb,
        values: preservedValues,
        errors: {},
        error: csrfErrorMsg,
        reattachNotice: true
      });
    }

    const { values, errors, parsedSubjectId, parsedSemester } = validateMaterialMetadata(req.body);

    let fileValidation = null;
    if (!req.file) {
      errors.file = 'Please attach a file to upload.';
    } else {
      fileValidation = validateFileForUpload(req.file.path, req.file.originalname, req.file.mimetype);
      if (!fileValidation.valid) {
        errors.file = fileValidation.error;
        safeDeleteFile(req.file.path);
        req.file = null;
      }
    }

    if (Object.keys(errors).length > 0) {
      if (req.file) {
        safeDeleteFile(req.file.path);
      }
      const firstError = Object.values(errors)[0];

      if (req.xhr || req.headers['x-requested-with'] === 'XMLHttpRequest') {
        return res.status(400).json({ error: firstError, errors });
      }

      return res.status(400).render('pages/materials/upload', {
        title: 'Upload Academic Resource',
        currentPath: '/upload',
        subjects,
        maxFileSizeMb,
        values,
        errors,
        error: firstError,
        reattachNotice: true
      });
    }

    try {
      const sanitizedOriginalName = path.basename(req.file.originalname).replace(/[\r\n\0]/g, '').trim();
      const fileExt = fileValidation.ext;
      const contentHash = await computeFileHash(req.file.path);

      const isAdmin = req.session.user.role === 'admin';
      const initialStatus = isAdmin ? 'approved' : 'pending';
      const reviewedBy = isAdmin ? req.session.user.id : null;
      const reviewedAt = isAdmin ? new Date().toISOString() : null;

      const stmt = db.prepare(`
        INSERT INTO materials (
          title, description, subject_id, topic, semester,
          file_path, original_filename, file_size, mime_type, file_extension,
          material_type, content_hash, status, uploaded_by, reviewed_by, reviewed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'notes', ?, ?, ?, ?, ?)
      `);

      stmt.run(
        values.title,
        values.description || null,
        parsedSubjectId,
        values.topic,
        parsedSemester,
        req.file.filename,
        sanitizedOriginalName,
        req.file.size,
        req.file.mimetype,
        fileExt,
        contentHash,
        initialStatus,
        req.session.user.id,
        reviewedBy,
        reviewedAt
      );

      if (isAdmin) {
        req.session.flash = {
          success: 'Published.'
        };
        if (req.xhr || req.headers['x-requested-with'] === 'XMLHttpRequest') {
          return res.json({ success: true, redirect: '/admin?tab=all' });
        }
        return res.redirect('/admin?tab=all');
      }

      req.session.flash = {
        success: 'Uploaded. It will be visible to students after admin approval.'
      };

      if (req.xhr || req.headers['x-requested-with'] === 'XMLHttpRequest') {
        return res.json({ success: true, redirect: '/my-uploads' });
      }

      return res.redirect('/my-uploads');
    } catch (insertErr) {
      console.error('Error inserting material record:', insertErr);
      if (req.file) safeDeleteFile(req.file.path);

      if (req.xhr || req.headers['x-requested-with'] === 'XMLHttpRequest') {
        return res.status(500).json({ error: 'A database error occurred while saving your submission.' });
      }

      return res.status(500).render('pages/materials/upload', {
        title: 'Upload Academic Resource',
        currentPath: '/upload',
        subjects,
        maxFileSizeMb,
        values,
        errors: { form: 'A database error occurred while saving your submission. Please try again.' },
        error: 'A database error occurred while saving your submission. Please try again.',
        reattachNotice: true
      });
    }
  });
}

function getMyUploads(req, res) {
  if (!req.session || !req.session.user) {
    return res.redirect('/login?next=/my-uploads');
  }

  if (req.session.user.role === 'admin') {
    return res.redirect('/admin?tab=all');
  }

  if (req.session.user.role !== 'teacher') {
    return res.status(403).render('pages/errors/403', {
      title: 'Access Forbidden',
      message: 'Only teachers and administrators can manage uploaded materials.'
    });
  }

  const materials = db.prepare(`
    SELECT m.*, s.name as subject_name, s.code as subject_code
    FROM materials m
    JOIN subjects s ON m.subject_id = s.id
    WHERE m.uploaded_by = ?
    ORDER BY m.created_at DESC
  `).all(req.session.user.id);

  const flash = req.session.flash || {};
  if (req.session.flash) {
    delete req.session.flash;
  }

  res.render('pages/materials/myUploads', {
    title: 'My Uploaded Materials',
    currentPath: '/my-uploads',
    materials,
    success: flash.success || null,
    error: flash.error || null
  });
}

function getSearchMaterials(req, res) {
  const query = (req.query.q || '').trim();
  const subjectId = req.query.subject ? parseInt(req.query.subject, 10) : null;
  const semester = req.query.semester ? parseInt(req.query.semester, 10) : null;

  let sql = `
    SELECT m.*, s.name as subject_name, s.code as subject_code, u.name as uploader_name
    FROM materials m
    JOIN subjects s ON m.subject_id = s.id
    JOIN users u ON m.uploaded_by = u.id
    WHERE m.status = 'approved'
  `;
  const params = [];

  if (query) {
    const pattern = `%${query.toLowerCase()}%`;
    sql += " AND (LOWER(m.title) LIKE ? OR LOWER(m.topic) LIKE ? OR LOWER(COALESCE(m.description, '')) LIKE ? OR LOWER(s.name) LIKE ?)";
    params.push(pattern, pattern, pattern, pattern);
  }
  if (subjectId && !isNaN(subjectId)) {
    sql += ' AND m.subject_id = ?';
    params.push(subjectId);
  }
  if (semester && !isNaN(semester) && semester >= 1 && semester <= 8) {
    sql += ' AND m.semester = ?';
    params.push(semester);
  }

  sql += ' ORDER BY m.created_at DESC';

  const materials = db.prepare(sql).all(...params);
  const subjects = db.prepare('SELECT id, code, name FROM subjects ORDER BY name ASC').all();

  res.render('pages/materials/search', {
    title: 'Search Materials',
    currentPath: '/materials/search',
    materials,
    subjects,
    query,
    selectedSubject: subjectId && !isNaN(subjectId) ? subjectId : null,
    selectedSemester: semester && !isNaN(semester) ? semester : null
  });
}

function getMaterialDetail(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(404).render('pages/errors/404', {
      title: 'Page Not Found',
      currentPath: req.path
    });
  }

  const material = db.prepare(`
    SELECT m.*, s.name as subject_name, s.code as subject_code, u.name as uploader_name
    FROM materials m
    JOIN subjects s ON m.subject_id = s.id
    JOIN users u ON m.uploaded_by = u.id
    WHERE m.id = ?
  `).get(id);

  if (!material) {
    return res.status(404).render('pages/errors/404', {
      title: 'Material Not Found',
      currentPath: req.path
    });
  }

  // Non-approved materials: only admin or the owning teacher can view.
  // Students must never see pending or rejected items (even legacy student uploads).
  if (material.status !== 'approved') {
    const user = req.session ? req.session.user : null;
    const isAuthorized = user && (user.role === 'admin' || (user.role === 'teacher' && user.id === material.uploaded_by));
    if (!isAuthorized) {
      return res.status(404).render('pages/errors/404', {
        title: 'Material Not Found',
        currentPath: req.path
      });
    }
  }

  res.render('pages/materials/detail', {
    title: material.title,
    currentPath: '/materials/' + id,
    material
  });
}

const INLINE_VIEWABLE_EXTENSIONS = new Set(['pdf', 'jpg', 'jpeg', 'png']);

function sanitizeDownloadFilename(rawName) {
  const base = path.basename(String(rawName || 'document'))
    .replace(/[\r\n\0"\\;]/g, '')
    .trim();
  return base || 'document';
}

function resolveSafeUploadPath(storedFilePath) {
  if (!storedFilePath || typeof storedFilePath !== 'string') return null;
  const uploadRoot = path.resolve(config.uploadDir);
  const safeName = path.basename(storedFilePath);
  if (safeName !== storedFilePath) return null;
  const absPath = path.resolve(uploadRoot, safeName);
  if (!absPath.startsWith(uploadRoot + path.sep)) return null;
  if (!fs.existsSync(absPath)) return null;
  return absPath;
}

function downloadMaterial(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(404).render('pages/errors/404', {
      title: 'Page Not Found',
      currentPath: req.path
    });
  }

  const material = db.prepare('SELECT * FROM materials WHERE id = ?').get(id);
  if (!material) {
    return res.status(404).render('pages/errors/404', {
      title: 'File Not Found',
      currentPath: req.path
    });
  }

  // Non-approved materials: only admin or the owning teacher can download.
  if (material.status !== 'approved') {
    const user = req.session ? req.session.user : null;
    const isAuthorized = user && (user.role === 'admin' || (user.role === 'teacher' && user.id === material.uploaded_by));
    if (!isAuthorized) {
      return res.status(404).render('pages/errors/404', {
        title: 'File Not Found',
        currentPath: req.path
      });
    }
  }

  const absPath = resolveSafeUploadPath(material.file_path);
  if (!absPath) {
    return res.status(404).render('pages/errors/404', {
      title: 'File Not Found',
      currentPath: req.path
    });
  }

  const safeFilename = sanitizeDownloadFilename(material.original_filename);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', material.mime_type || 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
  res.sendFile(absPath);
}

function viewMaterial(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(404).render('pages/errors/404', {
      title: 'Page Not Found',
      currentPath: req.path
    });
  }

  const material = db.prepare('SELECT * FROM materials WHERE id = ?').get(id);
  if (!material) {
    return res.status(404).render('pages/errors/404', {
      title: 'File Not Found',
      currentPath: req.path
    });
  }

  if (material.status !== 'approved') {
    const user = req.session ? req.session.user : null;
    const isAuthorized = user && (user.role === 'admin' || (user.role === 'teacher' && user.id === material.uploaded_by));
    if (!isAuthorized) {
      return res.status(404).render('pages/errors/404', {
        title: 'File Not Found',
        currentPath: req.path
      });
    }
  }

  const ext = String(material.file_extension || '').toLowerCase().replace(/^\./, '');
  if (!INLINE_VIEWABLE_EXTENSIONS.has(ext)) {
    return res.status(400).render('pages/errors/403', {
      title: 'Preview Not Supported',
      message: 'Inline viewing in the browser is only available for PDF and image files. Please use Download instead.'
    });
  }

  const absPath = resolveSafeUploadPath(material.file_path);
  if (!absPath) {
    return res.status(404).render('pages/errors/404', {
      title: 'File Not Found',
      currentPath: req.path
    });
  }

  const safeFilename = sanitizeDownloadFilename(material.original_filename);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', material.mime_type || 'application/octet-stream');
  res.setHeader('Content-Disposition', `inline; filename="${safeFilename}"`);
  res.setHeader('Content-Security-Policy', "default-src 'self'; object-src 'self'; img-src 'self'; frame-ancestors 'none';");
  res.sendFile(absPath);
}

function getEditMaterial(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(404).render('pages/errors/404', {
      title: 'Material Not Found',
      currentPath: req.path
    });
  }

  const material = db.prepare('SELECT * FROM materials WHERE id = ?').get(id);
  if (!material) {
    return res.status(404).render('pages/errors/404', {
      title: 'Material Not Found',
      currentPath: req.path
    });
  }

  const user = req.session.user;
  if (user.role !== 'admin' && (user.role !== 'teacher' || material.uploaded_by !== user.id)) {
    return res.status(403).render('pages/errors/403', {
      title: 'Access Forbidden',
      message: 'You can only edit your own uploaded materials.'
    });
  }

  const subjects = db.prepare('SELECT id, code, name FROM subjects ORDER BY name ASC').all();
  const isAdminRoute = req.path.startsWith('/admin/');

  res.render('pages/materials/edit', {
    title: 'Edit Material',
    currentPath: req.path,
    material,
    subjects,
    formAction: isAdminRoute ? `/admin/materials/${id}/edit` : `/materials/${id}/edit`,
    cancelUrl: user.role === 'admin' ? '/admin?tab=all' : '/my-uploads',
    values: {
      title: material.title,
      subject_id: String(material.subject_id),
      semester: String(material.semester),
      topic: material.topic,
      description: material.description || ''
    },
    errors: {},
    error: null
  });
}

function postEditMaterial(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(404).render('pages/errors/404', {
      title: 'Material Not Found',
      currentPath: req.path
    });
  }

  const material = db.prepare('SELECT * FROM materials WHERE id = ?').get(id);
  if (!material) {
    return res.status(404).render('pages/errors/404', {
      title: 'Material Not Found',
      currentPath: req.path
    });
  }

  const user = req.session.user;
  if (user.role !== 'admin' && (user.role !== 'teacher' || material.uploaded_by !== user.id)) {
    return res.status(403).render('pages/errors/403', {
      title: 'Access Forbidden',
      message: 'You can only edit your own uploaded materials.'
    });
  }

  const subjects = db.prepare('SELECT id, code, name FROM subjects ORDER BY name ASC').all();
  const isAdminRoute = req.path.startsWith('/admin/');
  const { values, errors, parsedSubjectId, parsedSemester } = validateMaterialMetadata(req.body);

  if (Object.keys(errors).length > 0) {
    return res.status(400).render('pages/materials/edit', {
      title: 'Edit Material',
      currentPath: req.path,
      material,
      subjects,
      formAction: isAdminRoute ? `/admin/materials/${id}/edit` : `/materials/${id}/edit`,
      cancelUrl: user.role === 'admin' ? '/admin?tab=all' : '/my-uploads',
      values,
      errors,
      error: Object.values(errors)[0]
    });
  }

  // If teacher edits an approved or rejected material, reset it to pending for re-approval
  if (user.role === 'teacher') {
    db.prepare(`
      UPDATE materials
      SET title = ?,
          description = ?,
          subject_id = ?,
          topic = ?,
          semester = ?,
          status = 'pending',
          rejection_reason = NULL,
          reviewed_by = NULL,
          reviewed_at = NULL,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(values.title, values.description || null, parsedSubjectId, values.topic, parsedSemester, id);

    req.session.flash = {
      success: 'Material updated. It is pending admin review before appearing to students.'
    };
    return res.redirect('/my-uploads');
  }

  // Admin edit: keeps current status unless specified cleanly
  db.prepare(`
    UPDATE materials
    SET title = ?,
        description = ?,
        subject_id = ?,
        topic = ?,
        semester = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(values.title, values.description || null, parsedSubjectId, values.topic, parsedSemester, id);

  req.session.flash = {
    success: `Updated "${values.title}".`
  };
  return res.redirect('/admin?tab=all');
}

function postDeleteMaterial(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(404).render('pages/errors/404', {
      title: 'Material Not Found',
      currentPath: req.path
    });
  }

  const material = db.prepare('SELECT * FROM materials WHERE id = ?').get(id);
  if (!material) {
    return res.status(404).render('pages/errors/404', {
      title: 'Material Not Found',
      currentPath: req.path
    });
  }

  const user = req.session.user;
  if (user.role !== 'admin' && (user.role !== 'teacher' || material.uploaded_by !== user.id)) {
    return res.status(403).render('pages/errors/403', {
      title: 'Access Forbidden',
      message: 'You can only delete your own uploaded materials.'
    });
  }

  const absPath = path.resolve(config.uploadDir, material.file_path);
  if (absPath.startsWith(config.uploadDir)) {
    safeDeleteFile(absPath);
  }

  db.prepare('DELETE FROM materials WHERE id = ?').run(id);

  req.session.flash = {
    success: `Deleted "${material.title}".`
  };

  if (user.role === 'admin') {
    return res.redirect('/admin?tab=all');
  }
  return res.redirect('/my-uploads');
}

module.exports = {
  getUpload,
  postUpload,
  getMyUploads,
  getSearchMaterials,
  getMaterialDetail,
  viewMaterial,
  downloadMaterial,
  getEditMaterial,
  postEditMaterial,
  postDeleteMaterial
};
