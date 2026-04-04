const jwt = require('jsonwebtoken');
const asyncHandler = require('../utils/asyncHandler');
const { UnauthorizedError } = require('../utils/errors');
const userRepository = require('../repositories/user.repository');

const authenticate = asyncHandler(async (req, res, next) => {
	const authHeader = req.headers.authorization || '';
	const token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

	if (!token) {
		throw new UnauthorizedError('No token provided');
	}

	if (!process.env.JWT_SECRET) {
		throw new UnauthorizedError('Invalid token');
	}

	let decoded;
	try {
		decoded = jwt.verify(token, process.env.JWT_SECRET);
	} catch (error) {
		throw new UnauthorizedError('Invalid token');
	}

	const user = await userRepository.findActiveUserWithRoleById(decoded.userId);
	if (!user) {
		throw new UnauthorizedError('User not found or inactive');
	}

	req.user = user;
	next();
});

module.exports = {
	authenticate
};