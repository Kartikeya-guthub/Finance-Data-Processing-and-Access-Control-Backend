const express = require('express');
const userController = require('../controllers/user.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/rbac.middleware');

const router = express.Router();

// All endpoints require admin permission
router.post('/', authenticate, authorize('manage:users'), userController.create);
router.get('/', authenticate, authorize('manage:users'), userController.getAll);
router.get('/:id', authenticate, authorize('manage:users'), userController.getById);
router.patch('/:id/role', authenticate, authorize('manage:users'), userController.updateRole);
router.patch('/:id/status', authenticate, authorize('manage:users'), userController.updateStatus);
router.delete('/:id', authenticate, authorize('manage:users'), userController.deleteUser);

module.exports = router;