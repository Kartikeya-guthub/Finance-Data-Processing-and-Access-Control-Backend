const sql = require('../config/db');

const findUserByEmail = async (email) => {
	const [user] = await sql`
		SELECT u.id, u.name, u.email, u.password_hash, u.role_id, u.status, r.name AS role_name
		FROM users u
		JOIN roles r ON r.id = u.role_id
		WHERE u.email = ${email}
		LIMIT 1
	`;

	return user || null;
};

const findRoleByName = async (name) => {
	const [role] = await sql`
		SELECT id, name
		FROM roles
		WHERE name = ${name}
		LIMIT 1
	`;

	return role || null;
};

const createUser = async ({ name, email, passwordHash, roleId, status = 'active' }) => {
	const [createdUser] = await sql`
		INSERT INTO users (name, email, password_hash, role_id, status)
		VALUES (${name}, ${email}, ${passwordHash}, ${roleId}, ${status})
		RETURNING id, name, email, role_id, status
	`;

	return createdUser;
};

const findActiveUserWithRoleById = async (id) => {
	const [user] = await sql`
		SELECT u.id, u.name, u.email, u.role_id, u.status, r.name AS role_name
		FROM users u
		JOIN roles r ON u.role_id = r.id
		WHERE u.id = ${id} AND u.status = 'active'
		LIMIT 1
	`;

	return user || null;
};

const findUserById = async (id) => {
	const [user] = await sql`
		SELECT u.id, u.name, u.email, u.role_id, u.status, r.name AS role_name
		FROM users u
		JOIN roles r ON u.role_id = r.id
		WHERE u.id = ${id}
		LIMIT 1
	`;

	return user || null;
};

const findRoleById = async (id) => {
	const [role] = await sql`
		SELECT id, name
		FROM roles
		WHERE id = ${id}
		LIMIT 1
	`;

	return role || null;
};

const checkEmailExists = async (email, excludeUserId = null) => {
	let query = sql`
		SELECT id
		FROM users
		WHERE email = ${email}
	`;

	if (excludeUserId) {
		query = sql`
			SELECT id
			FROM users
			WHERE email = ${email} AND id != ${excludeUserId}
		`;
	}

	const [user] = await query;
	return !!user;
};

const listUsers = async (limit, offset) => {
	const users = await sql`
		SELECT u.id, u.name, u.email, u.role_id, u.status, r.name AS role_name
		FROM users u
		JOIN roles r ON u.role_id = r.id
		ORDER BY u.created_at DESC
		LIMIT ${limit} OFFSET ${offset}
	`;

	return users;
};

const countUsers = async () => {
	const [result] = await sql`
		SELECT COUNT(*) as total
		FROM users
	`;

	return result?.total || 0;
};

const updateUserRole = async (userId, roleId) => {
	const [updatedUser] = await sql`
		UPDATE users
		SET role_id = ${roleId}
		WHERE id = ${userId}
		RETURNING id, name, email, role_id, status
	`;

	return updatedUser || null;
};

const updateUserStatus = async (userId, status) => {
	const [updatedUser] = await sql`
		UPDATE users
		SET status = ${status}
		WHERE id = ${userId}
		RETURNING id, name, email, role_id, status
	`;

	return updatedUser || null;
};

const deleteUser = async (userId) => {
	const [deletedUser] = await sql`
		UPDATE users
		SET status = 'deleted'
		WHERE id = ${userId}
		RETURNING id, name, email, role_id, status
	`;

	return deletedUser || null;
};

module.exports = {
	findUserByEmail,
	findRoleByName,
	findRoleById,
	createUser,
	findActiveUserWithRoleById,
	findUserById,
	checkEmailExists,
	listUsers,
	countUsers,
	updateUserRole,
	updateUserStatus,
	deleteUser
};