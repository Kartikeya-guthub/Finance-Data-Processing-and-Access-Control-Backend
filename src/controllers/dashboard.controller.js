const { sendSuccess } = require('../utils/response');
const asyncHandler = require('../utils/asyncHandler');
const dashboardService = require('../services/dashboard.service');

const getSummary = asyncHandler(async (req, res) => {
  const summary = await dashboardService.getSummary();
  return sendSuccess(res, summary, 'Dashboard summary retrieved successfully', 200);
});

const getByCategory = asyncHandler(async (req, res) => {
  const breakdown = await dashboardService.getByCategory();
  return sendSuccess(res, breakdown, 'Category breakdown retrieved successfully', 200);
});

const getTrends = asyncHandler(async (req, res) => {
  const trends = await dashboardService.getTrends(req.query);
  return sendSuccess(res, trends, 'Trends retrieved successfully', 200);
});

const getRecent = asyncHandler(async (req, res) => {
  const recent = await dashboardService.getRecent(req.query);
  return sendSuccess(res, recent, 'Recent records retrieved successfully', 200);
});

module.exports = {
  getSummary,
  getByCategory,
  getTrends,
  getRecent
};