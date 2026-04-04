const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/user.repository');
const { registerSchema, loginSchema } = require('../validations/auth.validation');
const { AppError, ValidationError, UnauthorizedError } = require('../utils/errors');
const auditService = require('./audit.service');

const ensureJwtSecret = () => {
	if (!process.env.JWT_SECRET) {
		throw new AppError('JWT secret is not configured', 500);
	}
};

const createTokenPayload = (user) => {
	return {
		userId: user.id,
		email: user.email,
		role: user.role_name,
		roleId: user.role_id
	};
};

const signJwt = (payload) => {
	ensureJwtSecret();
	return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1d' });
};

const register = async (input) => {
	const parsed = registerSchema.safeParse(input);
	if (!parsed.success) {
		const issues = parsed.error.issues.map((issue) => issue.message).join(', ');
		throw new ValidationError(issues || 'Invalid register payload');
	}

	const data = parsed.data;
	const existingUser = await userRepository.findUserByEmail(data.email);
	if (existingUser) {
		throw new AppError('Email already in use', 409);
	}

	const viewerRole = await userRepository.findRoleByName('viewer');
	if (!viewerRole) {
		throw new AppError('Default role viewer not found', 500);
	}

	const passwordHash = await bcrypt.hash(data.password, 10);
	const createdUser = await userRepository.createUser({
		name: data.name,
		email: data.email,
		passwordHash,
		roleId: viewerRole.id,
		status: 'active'
	});

	const tokenPayload = createTokenPayload({
		...createdUser,
		role_name: viewerRole.name
	});

	const token = signJwt(tokenPayload);

	return {
		token,
		user: {
			id: createdUser.id,
			name: createdUser.name,
			email: createdUser.email,
			role: viewerRole.name,
			roleId: createdUser.role_id,
			status: createdUser.status
		}
	};
};

const login = async (input, ip) => {
	const parsed = loginSchema.safeParse(input);
	if (!parsed.success) {
		const issues = parsed.error.issues.map((issue) => issue.message).join(', ');
		throw new ValidationError(issues || 'Invalid login payload');
	}

	const data = parsed.data;
	const user = await userRepository.findUserByEmail(data.email);
	if (!user) {
		throw new UnauthorizedError('Invalid credentials');
	}

	if (user.status !== 'active') {
		throw new UnauthorizedError('Invalid credentials');
	}

	const passwordMatch = await bcrypt.compare(data.password, user.password_hash);
	if (!passwordMatch) {
		throw new UnauthorizedError('Invalid credentials');
	}

	const tokenPayload = createTokenPayload(user);
	const token = signJwt(tokenPayload);

	await auditService.logAction({
		userId: user.id,
		action: 'LOGIN',
		entity: 'user',
		entityId: user.id,
		oldValue: null,
		newValue: { status: 'success' },
		ip
	});

	return {
		token,
		user: {
			id: user.id,
			name: user.name,
			email: user.email,
			role: user.role_name,
			roleId: user.role_id,
			status: user.status
		}
	};
};

module.exports = {
	register,
	login
};