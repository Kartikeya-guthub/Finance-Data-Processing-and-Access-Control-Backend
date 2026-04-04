const { sendSuccess, sendError } = require('../utils/response');
const asyncHandler = require('../utils/asyncHandler');
const userService = require('../services/user.service');

const create = asyncHandler(async (req, res) => {
	const createdUser = await userService.createUser(req.body);
	return sendSuccess(res, createdUser, 'User created successfully', 201);
});

const getAll = asyncHandler(async (req, res) => {
	const result = await userService.listUsers(req.query.page, req.query.limit);
	return sendSuccess(res, result.data, 'Users retrieved successfully', 200, result.pagination);
});

const getById = asyncHandler(async (req, res) => {
	const user = await userService.getUserById(req.params.id);
	return sendSuccess(res, user, 'User retrieved successfully', 200);
});

const updateRole = asyncHandler(async (req, res) => {
	const updatedUser = await userService.updateUserRole(req.params.id, req.body, req.user, req.ip);
	return sendSuccess(res, updatedUser, 'User role updated successfully', 200);
});

const updateStatus = asyncHandler(async (req, res) => {
	const updatedUser = await userService.updateUserStatus(req.params.id, req.body, req.user, req.ip);
	return sendSuccess(res, updatedUser, 'User status updated successfully', 200);
});

const deleteUser = asyncHandler(async (req, res) => {
	const deletedUser = await userService.deleteUser(req.params.id, req.user, req.ip);
	return sendSuccess(res, deletedUser, 'User deleted successfully', 200);
});

module.exports = {
	create,
	getAll,
	getById,
	updateRole,
	updateStatus,
	deleteUser
};