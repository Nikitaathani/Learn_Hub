const express = require('express');
const adminController = require('../controllers/adminController');
const materialsController = require('../controllers/materialsController');
const { requireActiveUser, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(requireActiveUser, requireRole('admin'));

router.get('/dashboard', adminController.getDashboard);

router.post('/materials/:id/approve', adminController.approveMaterial);
router.post('/materials/:id/reject', adminController.rejectMaterial);
router.get('/materials/:id/edit', materialsController.getEditMaterial);
router.post('/materials/:id/edit', materialsController.postEditMaterial);
router.post('/materials/:id/delete', materialsController.postDeleteMaterial);

router.post('/users/:id/toggle-status', adminController.toggleUserStatus);

module.exports = router;
