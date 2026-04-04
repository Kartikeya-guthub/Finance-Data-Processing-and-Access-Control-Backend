const express = require('express');
const dashboardController = require('../controllers/dashboard.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/rbac.middleware');

const router = express.Router();

router.get('/summary', authenticate, authorize('read:summaries'), dashboardController.getSummary);
router.get('/by-category', authenticate, authorize('read:summaries'), dashboardController.getByCategory);
router.get('/trends', authenticate, authorize('read:summaries'), dashboardController.getTrends);
router.get('/recent', authenticate, authorize('read:summaries'), dashboardController.getRecent);

module.exports = router;