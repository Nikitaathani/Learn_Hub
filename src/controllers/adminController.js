const db = require('../db/connection');

function getDashboard(req, res) {
  const validTabs = ['pending', 'all', 'users'];
  const currentTab = validTabs.includes(req.query.tab) ? req.query.tab : 'pending';

  const pendingMaterials = db.prepare(`
    SELECT m.*, s.name AS subject_name, s.code AS subject_code,
           u.name AS uploader_name, u.email AS uploader_email, u.role AS uploader_role
    FROM materials m
    JOIN subjects s ON m.subject_id = s.id
    JOIN users u ON m.uploaded_by = u.id
    WHERE m.status = 'pending'
    ORDER BY m.created_at DESC
  `).all();

  const allMaterials = db.prepare(`
    SELECT m.*, s.name AS subject_name, s.code AS subject_code,
           u.name AS uploader_name, u.email AS uploader_email, u.role AS uploader_role
    FROM materials m
    JOIN subjects s ON m.subject_id = s.id
    JOIN users u ON m.uploaded_by = u.id
    ORDER BY m.created_at DESC
  `).all();

  const usersList = db.prepare(`
    SELECT id, name, email, role, is_active, created_at
    FROM users
    ORDER BY created_at DESC
  `).all();

  const flash = req.session.flash || {};
  if (req.session.flash) {
    delete req.session.flash;
  }

  res.render('pages/admin/dashboard', {
    title: 'Admin Dashboard',
    currentPath: '/admin',
    currentTab,
    pendingMaterials,
    allMaterials,
    usersList,
    pendingCount: pendingMaterials.length,
    allMaterialsCount: allMaterials.length,
    usersCount: usersList.length,
    success: flash.success || null,
    error: flash.error || null
  });
}

function approveMaterial(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(404).render('pages/errors/404', {
      title: 'Material Not Found',
      currentPath: req.path
    });
  }

  const material = db.prepare('SELECT id, title FROM materials WHERE id = ?').get(id);
  if (!material) {
    return res.status(404).render('pages/errors/404', {
      title: 'Material Not Found',
      currentPath: req.path
    });
  }

  db.prepare(`
    UPDATE materials
    SET status = 'approved',
        rejection_reason = NULL,
        reviewed_by = ?,
        reviewed_at = datetime('now'),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(req.session.user.id, id);

  req.session.flash = {
    success: `Approved "${material.title}". It is now visible to students.`
  };

  res.redirect('/admin?tab=pending');
}

function rejectMaterial(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(404).render('pages/errors/404', {
      title: 'Material Not Found',
      currentPath: req.path
    });
  }

  const material = db.prepare('SELECT id, title FROM materials WHERE id = ?').get(id);
  if (!material) {
    return res.status(404).render('pages/errors/404', {
      title: 'Material Not Found',
      currentPath: req.path
    });
  }

  const reason = (req.body.rejection_reason || '').trim();
  if (!reason) {
    req.session.flash = {
      error: 'Please provide a rejection reason before rejecting a submission.'
    };
    return res.redirect('/admin?tab=pending');
  }

  db.prepare(`
    UPDATE materials
    SET status = 'rejected',
        rejection_reason = ?,
        reviewed_by = ?,
        reviewed_at = datetime('now'),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(reason, req.session.user.id, id);

  req.session.flash = {
    success: `Rejected "${material.title}" with feedback.`
  };

  res.redirect('/admin?tab=pending');
}

function toggleUserStatus(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(404).render('pages/errors/404', {
      title: 'User Not Found',
      currentPath: req.path
    });
  }

  const targetUser = db.prepare('SELECT id, name, role, is_active FROM users WHERE id = ?').get(id);
  if (!targetUser) {
    req.session.flash = { error: 'User account not found.' };
    return res.redirect('/admin?tab=users');
  }

  if (targetUser.role === 'admin') {
    req.session.flash = { error: 'Administrator accounts cannot be deactivated here.' };
    return res.redirect('/admin?tab=users');
  }

  const newStatus = targetUser.is_active === 1 ? 0 : 1;
  db.prepare(`
    UPDATE users
    SET is_active = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(newStatus, id);

  req.session.flash = {
    success: `${targetUser.name} has been ${newStatus === 1 ? 'activated' : 'deactivated'}.`
  };

  res.redirect('/admin?tab=users');
}

module.exports = {
  getDashboard,
  approveMaterial,
  rejectMaterial,
  toggleUserStatus
};
