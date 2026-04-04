const express = require('express');
const recordController = require('../controllers/record.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/rbac.middleware');
const { idempotencyMiddleware } = require('../middlewares/idempotency.middleware');

const router = express.Router();

router.post('/', authenticate, authorize('create:records'), idempotencyMiddleware, recordController.create);
router.get('/', authenticate, authorize('read:records'), recordController.getAll);
router.get('/:id', authenticate, authorize('read:records'), recordController.getById);
router.patch('/:id', authenticate, authorize('update:records'), recordController.update);
router.delete('/:id', authenticate, authorize('delete:records'), recordController.delete);

module.exports = router;