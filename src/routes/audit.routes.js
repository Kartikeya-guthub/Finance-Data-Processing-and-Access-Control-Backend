const express = require('express');
const auditController = require('../controllers/audit.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/rbac.middleware');

const router = express.Router();

router.get('/', authenticate, authorize('manage:users'), auditController.getAll);

module.exports = router;
