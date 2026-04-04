const bcrypt = require('bcrypt');
const userRepository = require('../repositories/user.repository');
const { createUserSchema, updateRoleSchema, updateStatusSchema, paginationSchema } = require('../validations/user.validation');
const { ValidationError, ConflictError, NotFoundError, ForbiddenError } = require('../utils/errors');
const auditService = require('./audit.service');

const validateCreateUserInput = (input) => {
	const parsed = createUserSchema.safeParse(input);
	if (!parsed.success) {
		const issues = parsed.error.issues.map((issue) => issue.message).join(', ');
		throw new ValidationError(issues || 'Invalid user creation payload');
	}
	return parsed.data;
};

const validateUpdateRoleInput = (input) => {
	const parsed = updateRoleSchema.safeParse(input);
	if (!parsed.success) {
		const issues = parsed.error.issues.map((issue) => issue.message).join(', ');
		throw new ValidationError(issues || 'Invalid role update payload');
	}
	return parsed.data;
};

const validateUpdateStatusInput = (input) => {
	const parsed = updateStatusSchema.safeParse(input);
	if (!parsed.success) {
		const issues = parsed.error.issues.map((issue) => issue.message).join(', ');
		throw new ValidationError(issues || 'Invalid status update payload');
	}
	return parsed.data;
};

const validatePaginationInput = (input) => {
	const parsed = paginationSchema.safeParse(input);
	if (!parsed.success) {
		const issues = parsed.error.issues.map((issue) => issue.message).join(', ');
		throw new ValidationError(issues || 'Invalid pagination parameters');
	}
	return parsed.data;
};

const isUniqueViolation = (error) => {
	return error && error.code === '23505';
};

const createUser = async (input) => {
	const validatedData = validateCreateUserInput(input);

	// Check if email already exists → 409 Conflict
	const emailExists = await userRepository.checkEmailExists(validatedData.email);
	if (emailExists) {
		throw new ConflictError('Email already in use');
	}

	// Find role by name
	const role = await userRepository.findRoleByName(validatedData.role);
	if (!role) {
		throw new ValidationError(`Role '${validatedData.role}' does not exist`);
	}

	// Hash password and create user
	const passwordHash = await bcrypt.hash(validatedData.password, 10);
	let createdUser;
	try {
		createdUser = await userRepository.createUser({
			name: validatedData.name,
			email: validatedData.email,
			passwordHash,
			roleId: role.id,
			status: 'active'
		});
	} catch (error) {
		if (isUniqueViolation(error)) {
			throw new ConflictError('Email already in use');
		}
		throw error;
	}

	// Return sanitized user (without password_hash)
	return {
		id: createdUser.id,
		name: createdUser.name,
		email: createdUser.email,
		role: validatedData.role,
		roleId: createdUser.role_id,
		status: createdUser.status
	};
};

const listUsers = async (page, limit) => {
	const validated = validatePaginationInput({ page, limit });
	const offset = (validated.page - 1) * validated.limit;

	const [users, total] = await Promise.all([
		userRepository.listUsers(validated.limit, offset),
		userRepository.countUsers()
	]);

	const sanitizedUsers = users.map((user) => ({
		id: user.id,
		name: user.name,
		email: user.email,
		role: user.role_name,
		roleId: user.role_id,
		status: user.status
	}));

	return {
		data: sanitizedUsers,
		pagination: {
			page: validated.page,
			limit: validated.limit,
			total,
			pages: Math.ceil(total / validated.limit)
		}
	};
};

const getUserById = async (userId) => {
	const user = await userRepository.findUserById(userId);
	if (!user) {
		throw new NotFoundError('User not found');
	}

	return {
		id: user.id,
		name: user.name,
		email: user.email,
		role: user.role_name,
		roleId: user.role_id,
		status: user.status
	};
};

const updateUserRole = async (userId, input, currentUser, ip) => {
	const validatedData = validateUpdateRoleInput(input);

	// Find target user
	const targetUser = await userRepository.findUserById(userId);
	if (!targetUser) {
		throw new NotFoundError('User not found');
	}

	// Find the new role
	const newRole = await userRepository.findRoleByName(validatedData.role);
	if (!newRole) {
		throw new ValidationError(`Role '${validatedData.role}' does not exist`);
	}

	// Update role
	const updatedUser = await userRepository.updateUserRole(userId, newRole.id);

	await auditService.logAction({
		userId: currentUser.id,
		action: 'ROLE_CHANGE',
		entity: 'user',
		entityId: userId,
		oldValue: { role: targetUser.role_name, roleId: targetUser.role_id },
		newValue: { role: validatedData.role, roleId: updatedUser.role_id },
		ip
	});

	return {
		id: updatedUser.id,
		name: updatedUser.name,
		email: updatedUser.email,
		role: validatedData.role,
		roleId: updatedUser.role_id,
		status: updatedUser.status
	};
};

const updateUserStatus = async (userId, input, currentUser, ip) => {
	const validatedData = validateUpdateStatusInput(input);

	// Find target user
	const targetUser = await userRepository.findUserById(userId);
	if (!targetUser) {
		throw new NotFoundError('User not found');
	}

	// Admin cannot deactivate their own account
	if (String(userId) === String(currentUser.id) && validatedData.status === 'inactive') {
		throw new ForbiddenError('Admin cannot deactivate their own account');
	}

	// Update status
	const updatedUser = await userRepository.updateUserStatus(userId, validatedData.status);

	await auditService.logAction({
		userId: currentUser.id,
		action: validatedData.status === 'inactive' ? 'DEACTIVATE' : 'STATUS_CHANGE',
		entity: 'user',
		entityId: userId,
		oldValue: { status: targetUser.status },
		newValue: { status: updatedUser.status },
		ip
	});

	return {
		id: updatedUser.id,
		name: updatedUser.name,
		email: updatedUser.email,
		role: targetUser.role_name,
		roleId: updatedUser.role_id,
		status: updatedUser.status
	};
};

const deleteUser = async (userId, currentUser, ip) => {
	// Find target user
	const targetUser = await userRepository.findUserById(userId);
	if (!targetUser) {
		throw new NotFoundError('User not found');
	}

	// Soft delete (set status to 'deleted')
	const deletedUser = await userRepository.deleteUser(userId);

	await auditService.logAction({
		userId: currentUser.id,
		action: 'SOFT_DELETE',
		entity: 'user',
		entityId: userId,
		oldValue: { status: targetUser.status },
		newValue: { status: deletedUser.status },
		ip
	});

	return {
		id: deletedUser.id,
		name: deletedUser.name,
		email: deletedUser.email,
		role: targetUser.role_name,
		roleId: deletedUser.role_id,
		status: deletedUser.status
	};
};

module.exports = {
	createUser,
	listUsers,
	getUserById,
	updateUserRole,
	updateUserStatus,
	deleteUser
};