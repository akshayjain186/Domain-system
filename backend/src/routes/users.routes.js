const express = require('express');

const {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  setUserDomains,
  getUserDomains,
} = require('../controllers/users.controller');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');

const router = express.Router();

router.use(requireAuth);

router.get('/', requireRole('admin'), listUsers);
router.post('/', requireRole('admin'), createUser);
router.put('/:id', requireRole('admin'), updateUser);
router.delete('/:id', requireRole('admin'), deleteUser);

router.get('/:id/domains', requireRole('admin'), getUserDomains);
router.put('/:id/domains', requireRole('admin'), setUserDomains);

module.exports = router;
