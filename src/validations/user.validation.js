const { z } = require('zod');

const createUserSchema = z.object({
	name: z.string().trim().min(2).max(100),
	email: z.email().max(255),
	password: z.string().min(8).max(128),
	role: z.string().trim().toLowerCase().min(1, 'Role is required').max(50)
});

const updateRoleSchema = z.object({
	role: z.string().trim().toLowerCase().min(1, 'Role is required').max(50)
});

const updateStatusSchema = z.object({
	status: z.enum(['active', 'inactive']).refine((val) => val !== 'deleted', {
		message: 'Cannot set status to deleted via this endpoint; use DELETE instead'
	})
});

const paginationSchema = z.object({
	page: z.coerce.number().int().positive().default(1),
	limit: z.coerce.number().int().positive().default(10)
});

module.exports = {
	createUserSchema,
	updateRoleSchema,
	updateStatusSchema,
	paginationSchema
};