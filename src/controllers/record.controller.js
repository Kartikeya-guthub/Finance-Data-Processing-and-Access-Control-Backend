const { sendSuccess } = require('../utils/response');
const asyncHandler = require('../utils/asyncHandler');
const recordService = require('../services/record.service');

const create = asyncHandler(async (req, res) => {
  const created = await recordService.createRecord(req.body, req.user, req.ip);
  return sendSuccess(res, created, 'Record created successfully', 201);
});

const getAll = asyncHandler(async (req, res) => {
  const result = await recordService.listRecords(req.query);
  return sendSuccess(res, result.data, 'Records retrieved successfully', 200, result.metadata);
});

const getById = asyncHandler(async (req, res) => {
  const record = await recordService.getRecordById(req.params.id);
  return sendSuccess(res, record, 'Record retrieved successfully', 200);
});

const update = asyncHandler(async (req, res) => {
  const updated = await recordService.updateRecord(req.params.id, req.body, req.user, req.ip);
  return sendSuccess(res, updated, 'Record updated successfully', 200);
});

const remove = asyncHandler(async (req, res) => {
  const deleted = await recordService.deleteRecord(req.params.id, req.user, req.ip);
  return sendSuccess(res, deleted, 'Record deleted successfully', 200);
});

module.exports = {
  create,
  getAll,
  getById,
  update,
  delete: remove
};