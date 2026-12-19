const express = require('express');
const materialsController = require('../controllers/materialsController');
const { requireActiveUser, requireRole, requireUploadRole } = require('../middleware/auth');
const { uploadSingle } = require('../middleware/upload');

const router = express.Router();

// All material routes require an active authenticated user.
router.use(requireActiveUser);

// Static sub-paths must be registered before the "/:id" wildcard.
router.get('/mine', requireRole('teacher', 'admin'), materialsController.getMyUploads);

// Upload: role check runs BEFORE multer so no file is written for unauthorized users.
router.post(
  '/',
  requireUploadRole,
  uploadSingle,
  materialsController.postUpload
);

// Browse / search approved materials.
router.get('/', materialsController.listMaterials);

router.get('/:id/edit', requireRole('teacher', 'admin'), materialsController.getEditMaterial);
router.post('/:id/edit', requireRole('teacher', 'admin'), materialsController.postEditMaterial);
router.post('/:id/delete', requireRole('teacher', 'admin'), materialsController.postDeleteMaterial);
router.get('/:id/view', materialsController.viewMaterial);
router.get('/:id/download', materialsController.downloadMaterial);
router.get('/:id', materialsController.getMaterial);

module.exports = router;
