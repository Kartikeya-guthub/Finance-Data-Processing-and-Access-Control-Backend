const authService = require('../services/auth.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const register = asyncHandler(async (req, res) => {
	const data = await authService.register(req.body);
	return sendSuccess(res, data, 'Registered successfully', 201);
});

const login = asyncHandler(async (req, res) => {
	const data = await authService.login(req.body, req.ip);
	return sendSuccess(res, data, 'Logged in successfully', 200);
});

module.exports = {
	register,
	login
};