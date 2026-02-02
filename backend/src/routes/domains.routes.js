const express = require('express');

const {
  listDomains,
  createDomain,
  updateDomain,
  deleteDomain,
  listMyDomains,
} = require('../controllers/domains.controller');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');

const router = express.Router();

router.use(requireAuth);

router.get('/', requireRole('admin'), listDomains);
router.post('/', requireRole('admin'), createDomain);
router.put('/:id', requireRole('admin'), updateDomain);
router.delete('/:id', requireRole('admin'), deleteDomain);

router.get('/me/assigned', listMyDomains);

module.exports = router;
