const { z } = require('zod');

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const createRecordSchema = z.object({
	amount: z.number().positive(),
	type: z.enum(['income', 'expense']),
	category_id: z.string().uuid(),
	date: z.string().regex(dateRegex, 'Date must be in YYYY-MM-DD format'),
	notes: z.string().max(500).optional()
});

const updateRecordSchema = createRecordSchema.partial().refine(
	(payload) => Object.keys(payload).length > 0,
	'At least one field is required for update'
);

const recordIdSchema = z.object({
	id: z.string().uuid()
});

const recordPaginationSchema = z.object({
	page: z.coerce.number().int().positive().default(1),
	limit: z.coerce.number().int().positive().max(100).default(20)
});

const listRecordsQuerySchema = recordPaginationSchema.extend({
	type: z.enum(['income', 'expense']).optional(),
	category_id: z.string().uuid().optional(),
	from: z.string().regex(dateRegex, 'From date must be in YYYY-MM-DD format').optional(),
	to: z.string().regex(dateRegex, 'To date must be in YYYY-MM-DD format').optional(),
	search: z.string().trim().max(255).optional()
}).refine(
	(payload) => {
		if (!payload.from || !payload.to) {
			return true;
		}
		return payload.from <= payload.to;
	},
	{
		message: 'from must be less than or equal to to',
		path: ['from']
	}
);

module.exports = {
	createRecordSchema,
	updateRecordSchema,
	recordIdSchema,
	recordPaginationSchema,
	listRecordsQuerySchema
};