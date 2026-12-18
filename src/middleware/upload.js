const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const config = require('../config/env');

// Ensure upload directory exists outside public/
const uploadDir = config.uploadDir;
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Allowed extensions and MIME types mapping
const ALLOWED_MIME_TYPES = {
  pdf: ['application/pdf'],
  doc: ['application/msword'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  ppt: ['application/vnd.ms-powerpoint'],
  pptx: ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  jpg: ['image/jpeg'],
  jpeg: ['image/jpeg'],
  png: ['image/png'],
  mp4: ['video/mp4']
};

const FILE_TYPE_GROUP_DEFS = [
  { key: 'pdf', subtitle: 'Lecture slides', exts: ['pdf'], tileClass: 'ft-pdf' },
  { key: 'doc', subtitle: 'Reports & notes', exts: ['doc', 'docx'], tileClass: 'ft-doc' },
  { key: 'ppt', subtitle: 'Slide decks', exts: ['ppt', 'pptx'], tileClass: 'ft-ppt' },
  { key: 'jpg', subtitle: 'Diagram scans', exts: ['jpg', 'jpeg'], tileClass: 'ft-jpg' },
  { key: 'png', subtitle: 'Schematics', exts: ['png'], tileClass: 'ft-png' },
  { key: 'mp4', subtitle: 'Lab recordings', exts: ['mp4'], tileClass: 'ft-mp4' }
];

function getAllowedExtensions() {
  return Object.keys(ALLOWED_MIME_TYPES);
}

function getAcceptedFileTypeGroups() {
  const allowed = new Set(getAllowedExtensions());
  return FILE_TYPE_GROUP_DEFS
    .map(group => ({
      ...group,
      activeExts: group.exts.filter(ext => allowed.has(ext))
    }))
    .filter(group => group.activeExts.length > 0)
    .map(group => ({
      ...group,
      label: group.activeExts.map(ext => ext.toUpperCase()).join(' & ')
    }));
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const randomName = crypto.randomUUID() + ext;
    cb(null, randomName);
  }
});

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase().replace(/^\./, '');
  const mime = file.mimetype.toLowerCase();

  const validMimes = ALLOWED_MIME_TYPES[ext];
  if (!validMimes || !validMimes.includes(mime)) {
    const err = new Error('Unsupported file format. File type not allowed. Use PDF, DOC, DOCX, PPT, PPTX, JPG, JPEG, PNG or MP4.');
    err.code = 'INVALID_FILE_TYPE';
    return cb(err, false);
  }

  cb(null, true);
}

const maxFileSizeBytes = (config.maxFileSizeMb || 500) * 1024 * 1024;

const multerInstance = multer({
  storage: storage,
  limits: {
    fileSize: maxFileSizeBytes,
    files: 1,
    fields: 20,
    fieldSize: 1024 * 1024 // 1 MB limit for individual text fields
  },
  fileFilter: fileFilter
});

function verifyFileSignature(filePath, ext) {
  try {
    if (!fs.existsSync(filePath)) return false;
    const fd = fs.openSync(filePath, 'r');
    const buffer = Buffer.alloc(16);
    const bytesRead = fs.readSync(fd, buffer, 0, 16, 0);
    fs.closeSync(fd);

    if (bytesRead < 4) return false;

    const cleanExt = ext.toLowerCase().replace(/^\./, '');

    switch (cleanExt) {
      case 'pdf': {
        // %PDF -> 25 50 44 46 (allow optional leading UTF-8 BOM or whitespace before %PDF)
        const head = buffer.subarray(0, bytesRead).toString('latin1').replace(/^\xEF\xBB\xBF/, '').trimStart();
        return head.startsWith('%PDF');
      }
      case 'jpg':
      case 'jpeg':
        // FF D8 FF
        return buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF;
      case 'png':
        // 89 50 4E 47
        return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47;
      case 'mp4':
        // "ftyp" at byte 4 (bytes 4-7: 66 74 79 70)
        return bytesRead >= 8 && buffer[4] === 0x66 && buffer[5] === 0x74 && buffer[6] === 0x79 && buffer[7] === 0x70;
      case 'doc':
      case 'ppt':
        // D0 CF 11 E0
        return buffer[0] === 0xD0 && buffer[1] === 0xCF && buffer[2] === 0x11 && buffer[3] === 0xE0;
      case 'docx':
      case 'pptx':
        // PK 03 04 -> 50 4B 03 04
        return buffer[0] === 0x50 && buffer[1] === 0x4B && buffer[2] === 0x03 && buffer[3] === 0x04;
      default:
        return false;
    }
  } catch (err) {
    return false;
  }
}

/**
 * Shared validation helper used by both HTTP upload and bulk CLI importer.
 * Checks extension, size bounds, and magic-byte signature.
 */
function validateFileForUpload(filePath, originalName, declaredMime) {
  const ext = path.extname(originalName || filePath).toLowerCase().replace(/^\./, '');
  const allowedMimes = ALLOWED_MIME_TYPES[ext];
  if (!allowedMimes) {
    return {
      valid: false,
      error: `Unsupported file format (.${ext || 'unknown'}). File type not allowed. Use PDF, DOC, DOCX, PPT, PPTX, JPG, JPEG, PNG or MP4.`
    };
  }

  if (declaredMime && !allowedMimes.includes(declaredMime.toLowerCase())) {
    return {
      valid: false,
      error: 'Unsupported file format. File content type does not match its file extension.'
    };
  }

  if (!fs.existsSync(filePath)) {
    return { valid: false, error: 'File does not exist on disk.' };
  }

  const stat = fs.statSync(filePath);
  if (!stat.isFile()) {
    return { valid: false, error: 'Path is not a regular file.' };
  }
  if (stat.size <= 0) {
    return { valid: false, error: 'File is empty (0 bytes).' };
  }
  if (stat.size > maxFileSizeBytes) {
    return {
      valid: false,
      error: `File exceeds maximum size limit (${config.maxFileSizeMb || 500} MB).`
    };
  }

  if (!verifyFileSignature(filePath, ext)) {
    return {
      valid: false,
      error: 'File content signature does not match its declared extension. Upload rejected.'
    };
  }

  return {
    valid: true,
    ext,
    mimeType: allowedMimes[0],
    size: stat.size
  };
}

/**
 * Compute SHA-256 hex digest of a file on disk using streaming.
 */
function computeFileHash(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', chunk => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

function safeDeleteFile(filePath) {
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (e) {
      // ignore unlink errors
    }
  }
}

module.exports = {
  ALLOWED_MIME_TYPES,
  getAllowedExtensions,
  getAcceptedFileTypeGroups,
  uploadSingle: multerInstance.single('file'),
  verifyFileSignature,
  validateFileForUpload,
  computeFileHash,
  safeDeleteFile,
  maxFileSizeBytes
};
