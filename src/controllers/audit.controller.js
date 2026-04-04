const { sendSuccess } = require('../utils/response');
const asyncHandler = require('../utils/asyncHandler');
const auditService = require('../services/audit.service');

const getAll = asyncHandler(async (req, res) => {
  const result = await auditService.listAuditLogs(req.query);
  return sendSuccess(res, result.data, 'Audit logs retrieved successfully', 200, result.metadata);
});

module.exports = {
  getAll
};
