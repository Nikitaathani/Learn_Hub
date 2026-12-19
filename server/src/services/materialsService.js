const path = require('path');
const fs = require('fs');
const config = require('../config/env');
const subjectsRepository = require('../repositories/subjectsRepository');

const INLINE_VIEWABLE_EXTENSIONS = new Set(['pdf', 'jpg', 'jpeg', 'png']);

/**
 * Validate material metadata fields. Returns { values, errors, parsedSubjectId, parsedSemester }.
 */
async function validateMaterialMetadata(body) {
  const { title, subject_id, semester, topic, description } = body || {};
  const values = {
    title: (title || '').trim(),
    subject_id: String((subject_id || '')).trim(),
    semester: String((semester || '')).trim(),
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
    const subject = await subjectsRepository.findById(parsedSubjectId);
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

/**
 * Whether a user may view/download a non-approved material.
 * Admin may view anything; a teacher may view their own; nobody else.
 */
function canAccessNonApproved(material, user) {
  if (material.status === 'approved') return true;
  if (!user) return false;
  if (user.role === 'admin') return true;
  return user.role === 'teacher' && user.id === material.uploaded_by;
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

function sanitizeDownloadFilename(rawName) {
  const base = path.basename(String(rawName || 'document'))
    .replace(/[\r\n\0"\\;]/g, '')
    .trim();
  return base || 'document';
}

function isInlineViewable(extension) {
  const ext = String(extension || '').toLowerCase().replace(/^\./, '');
  return INLINE_VIEWABLE_EXTENSIONS.has(ext);
}

module.exports = {
  INLINE_VIEWABLE_EXTENSIONS,
  validateMaterialMetadata,
  canAccessNonApproved,
  resolveSafeUploadPath,
  sanitizeDownloadFilename,
  isInlineViewable
};
