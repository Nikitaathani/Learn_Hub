const materialsRepository = require('../repositories/materialsRepository');
const usersRepository = require('../repositories/usersRepository');

/**
 * GET /api/admin/dashboard?tab=pending|all|users
 */
async function getDashboard(req, res, next) {
  try {
    const validTabs = ['pending', 'all', 'users'];
    const currentTab = validTabs.includes(req.query.tab) ? req.query.tab : 'pending';

    const pendingMaterials = await materialsRepository.listByStatus('pending');
    const allMaterials = await materialsRepository.listAllWithUploader();
    const usersList = await usersRepository.listAll();

    res.json({
      data: {
        currentTab,
        pendingMaterials,
        allMaterials,
        usersList,
        pendingCount: pendingMaterials.length,
        allMaterialsCount: allMaterials.length,
        usersCount: usersList.length
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/admin/materials/:id/approve
 */
async function approveMaterial(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Material not found.' } });
    }

    const material = await materialsRepository.findById(id);
    if (!material) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Material not found.' } });
    }

    await materialsRepository.setApproved(id, req.session.user.id);
    res.json({ data: { message: `Approved "${material.title}". It is now visible to students.` } });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/admin/materials/:id/reject
 */
async function rejectMaterial(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Material not found.' } });
    }

    const material = await materialsRepository.findById(id);
    if (!material) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Material not found.' } });
    }

    const reason = (req.body && req.body.rejection_reason ? String(req.body.rejection_reason) : '').trim();
    if (!reason) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Please provide a rejection reason before rejecting a submission.', fields: { rejection_reason: 'Rejection reason is required.' } }
      });
    }

    await materialsRepository.setRejected(id, req.session.user.id, reason);
    res.json({ data: { message: `Rejected "${material.title}" with feedback.` } });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/admin/users/:id/toggle-status
 */
async function toggleUserStatus(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found.' } });
    }

    const targetUser = await usersRepository.findById(id);
    if (!targetUser) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User account not found.' } });
    }

    if (targetUser.role === 'admin') {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Administrator accounts cannot be deactivated here.' } });
    }

    const newStatus = targetUser.is_active === 1 ? 0 : 1;
    await usersRepository.setActiveStatus(id, newStatus);

    res.json({ data: { message: `${targetUser.name} has been ${newStatus === 1 ? 'activated' : 'deactivated'}.`, isActive: newStatus } });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
  approveMaterial,
  rejectMaterial,
  toggleUserStatus
};
