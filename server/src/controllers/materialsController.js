const path = require('path');
const config = require('../config/env');
const materialsRepository = require('../repositories/materialsRepository');
const subjectsRepository = require('../repositories/subjectsRepository');
const materialsService = require('../services/materialsService');
const storageService = require('../services/storageService');
const { validateCsrfToken } = require('../middleware/csrf');
const { validateFileForUpload, computeFileHash, safeDeleteFile } = require('../middleware/upload');

/**
 * GET /api/materials
 * Browse (semester/subject filters) and search (q) approved materials.
 */
async function listMaterials(req, res, next) {
  try {
    const semester = req.query.semester ? parseInt(req.query.semester, 10) : null;
    const subjectId = req.query.subject ? parseInt(req.query.subject, 10) : null;
    const text = (req.query.q || '').trim();

    const validSemester = semester && !isNaN(semester) ? semester : null;
    const validSubject = subjectId && !isNaN(subjectId) ? subjectId : null;

    const materials = text
      ? await materialsRepository.searchApproved({ text, subjectId: validSubject, semester: validSemester })
      : await materialsRepository.listApproved({ subjectId: validSubject, semester: validSemester });

    const subjects = await subjectsRepository.listAll();
    const selectedSubject = validSubject ? subjects.find((s) => s.id === validSubject) || null : null;

    res.json({
      data: {
        materials,
        subjects,
        query: text,
        selectedSemester: validSemester,
        selectedSubject
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/materials/:id
 */
async function getMaterial(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Material not found.' } });
    }

    const material = await materialsRepository.findDetailById(id);
    if (!material) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Material not found.' } });
    }

    const user = req.session ? req.session.user : null;
    if (!materialsService.canAccessNonApproved(material, user)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Material not found.' } });
    }

    res.json({ data: { material } });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/materials  (multipart upload; teacher + admin only; role checked pre-multer)
 */
async function postUpload(req, res, next) {
  try {
    // CSRF must be verified after multer parses the multipart body.
    if (!validateCsrfToken(req)) {
      if (req.file) safeDeleteFile(req.file.path);
      return res.status(403).json({
        error: { code: 'CSRF_INVALID', message: 'Your form security token expired or is missing. Please reload the page and reattach your file.' }
      });
    }

    const { values, errors, parsedSubjectId, parsedSemester } = await materialsService.validateMaterialMetadata(req.body);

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
      if (req.file) safeDeleteFile(req.file.path);
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: Object.values(errors)[0], fields: errors },
        values
      });
    }

    const fileKey = req.file.filename;

    const sanitizedOriginalName = path.basename(req.file.originalname).replace(/[\r\n\0]/g, '').trim();

    let contentHash;
    try {
      contentHash = await computeFileHash(req.file.path);
    } catch (hashErr) {
      safeDeleteFile(req.file.path);
      return next(hashErr);
    }

    const isAdmin = req.session.user.role === 'admin';
    const initialStatus = isAdmin ? 'approved' : 'pending';
    const reviewedBy = isAdmin ? req.session.user.id : null;
    const reviewedAt = isAdmin ? new Date() : null;

    // Move the file into durable storage before touching the database. When a
    // bucket is configured the container's local upload directory (wiped on
    // every deploy) is not used. In production the bucket is mandatory: a
    // missing bucket or a failed upload returns 503 and never writes a local
    // file. Only development/test may keep the file on local disk (where it
    // already sits under fileKey).
    try {
      if (storageService.remoteEnabled()) {
        await storageService.uploadFile(req.file.path, fileKey, req.file.mimetype);
        safeDeleteFile(req.file.path);
      } else if (!storageService.localFallbackAllowed()) {
        safeDeleteFile(req.file.path);
        return res.status(503).json({
          error: { code: 'STORAGE_UNAVAILABLE', message: 'File storage is temporarily unavailable. Please try again later.' }
        });
      }
    } catch (storageErr) {
      safeDeleteFile(req.file.path);
      console.error('[materials] storage upload failed:', storageErr.message);
      return res.status(503).json({
        error: { code: 'STORAGE_UNAVAILABLE', message: 'File storage is temporarily unavailable. Please try again later.' }
      });
    }

    // Persist metadata. If the insert fails after the object already reached the
    // bucket, delete that object so no orphan is left behind.
    try {
      const id = await materialsRepository.create({
        title: values.title,
        description: values.description || null,
        subject_id: parsedSubjectId,
        topic: values.topic,
        semester: parsedSemester,
        file_path: fileKey,
        original_filename: sanitizedOriginalName,
        file_size: req.file.size,
        mime_type: req.file.mimetype,
        file_extension: fileValidation.ext,
        material_type: 'notes',
        content_hash: contentHash,
        status: initialStatus,
        uploaded_by: req.session.user.id,
        reviewed_by: reviewedBy,
        reviewed_at: reviewedAt
      });

      const redirect = isAdmin ? '/admin?tab=all' : '/my-uploads';
      const message = isAdmin
        ? 'Published.'
        : 'Uploaded. It will be visible to students after admin approval.';

      return res.status(201).json({ data: { id, status: initialStatus, redirect, message } });
    } catch (insertErr) {
      if (storageService.remoteEnabled()) {
        await storageService.deleteObject(fileKey);
      } else if (req.file) {
        safeDeleteFile(req.file.path);
      }
      return next(insertErr);
    }
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/materials/mine  (teacher's own uploads; admins get the admin listing)
 */
async function getMyUploads(req, res, next) {
  try {
    const materials = await materialsRepository.listByUploader(req.session.user.id);
    res.json({ data: { materials } });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/materials/:id/edit
 */
async function postEditMaterial(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Material not found.' } });
    }

    const material = await materialsRepository.findById(id);
    if (!material) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Material not found.' } });
    }

    const user = req.session.user;
    if (user.role !== 'admin' && (user.role !== 'teacher' || material.uploaded_by !== user.id)) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You can only edit your own uploaded materials.' } });
    }

    const { values, errors, parsedSubjectId, parsedSemester } = await materialsService.validateMaterialMetadata(req.body);
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: Object.values(errors)[0], fields: errors },
        values
      });
    }

    const resetToPending = user.role === 'teacher';
    await materialsRepository.updateMetadata(
      id,
      { title: values.title, description: values.description || null, subject_id: parsedSubjectId, topic: values.topic, semester: parsedSemester },
      { resetToPending }
    );

    const message = resetToPending
      ? 'Material updated. It is pending admin review before appearing to students.'
      : `Updated "${values.title}".`;
    const redirect = user.role === 'admin' ? '/admin?tab=all' : '/my-uploads';

    res.json({ data: { message, redirect } });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/materials/:id/delete
 */
async function postDeleteMaterial(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Material not found.' } });
    }

    const material = await materialsRepository.findById(id);
    if (!material) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Material not found.' } });
    }

    const user = req.session.user;
    if (user.role !== 'admin' && (user.role !== 'teacher' || material.uploaded_by !== user.id)) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You can only delete your own uploaded materials.' } });
    }

    await storageService.deleteObject(material.file_path);

    await materialsRepository.remove(id);

    const redirect = user.role === 'admin' ? '/admin?tab=all' : '/my-uploads';
    res.json({ data: { message: `Deleted "${material.title}".`, redirect } });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/materials/:id/download  (attachment)
 */
async function downloadMaterial(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'File not found.' } });
    }

    const material = await materialsRepository.findById(id);
    if (!material) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'File not found.' } });
    }

    const user = req.session ? req.session.user : null;
    if (!materialsService.canAccessNonApproved(material, user)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'File not found.' } });
    }

    const file = await storageService.openReadStream(material.file_path);
    if (!file) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'File not found.' } });
    }

    const safeFilename = materialsService.sanitizeDownloadFilename(material.original_filename);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', material.mime_type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    if (file.contentLength) res.setHeader('Content-Length', String(file.contentLength));
    file.stream.on('error', () => { if (!res.headersSent) res.status(500); res.end(); });
    return file.stream.pipe(res);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/materials/:id/view  (inline; PDF and images only)
 */
async function viewMaterial(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'File not found.' } });
    }

    const material = await materialsRepository.findById(id);
    if (!material) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'File not found.' } });
    }

    const user = req.session ? req.session.user : null;
    if (!materialsService.canAccessNonApproved(material, user)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'File not found.' } });
    }

    if (!materialsService.isInlineViewable(material.file_extension)) {
      return res.status(400).json({
        error: { code: 'PREVIEW_UNSUPPORTED', message: 'Inline viewing in the browser is only available for PDF and image files. Please use Download instead.' }
      });
    }

    const file = await storageService.openReadStream(material.file_path);
    if (!file) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'File not found.' } });
    }

    const safeFilename = materialsService.sanitizeDownloadFilename(material.original_filename);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', material.mime_type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${safeFilename}"`);
    res.setHeader('Content-Security-Policy', "default-src 'self'; object-src 'self'; img-src 'self'; frame-ancestors 'none';");
    if (file.contentLength) res.setHeader('Content-Length', String(file.contentLength));
    file.stream.on('error', () => { if (!res.headersSent) res.status(500); res.end(); });
    return file.stream.pipe(res);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/materials/:id/edit  (metadata + subjects for the edit form)
 */
async function getEditMaterial(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Material not found.' } });
    }

    const material = await materialsRepository.findById(id);
    if (!material) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Material not found.' } });
    }

    const user = req.session.user;
    if (user.role !== 'admin' && (user.role !== 'teacher' || material.uploaded_by !== user.id)) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You can only edit your own uploaded materials.' } });
    }

    const subjects = await subjectsRepository.listAll();
    res.json({ data: { material, subjects } });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listMaterials,
  getMaterial,
  postUpload,
  getMyUploads,
  postEditMaterial,
  postDeleteMaterial,
  downloadMaterial,
  viewMaterial,
  getEditMaterial
};
