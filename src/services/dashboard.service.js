const { z } = require('zod');
const dashboardRepository = require('../repositories/dashboard.repository');
const { ValidationError } = require('../utils/errors');

const currentYear = new Date().getFullYear();

const trendsQuerySchema = z.object({
	period: z.enum(['monthly']).default('monthly'),
	year: z.coerce.number().int().min(2000).max(2100).default(currentYear)
});

const recentQuerySchema = z.object({
	limit: z.coerce.number().int().positive().max(100).default(5)
});

const validateOrThrow = (schema, input, message) => {
	const parsed = schema.safeParse(input);
	if (!parsed.success) {
		const issues = parsed.error.issues.map((issue) => issue.message).join(', ');
		throw new ValidationError(issues || message);
	}
	return parsed.data;
};

const getSummary = async () => {
	const summary = await dashboardRepository.getSummary();

	return {
		totalIncome: Number(summary.total_income || 0),
		totalExpenses: Number(summary.total_expenses || 0),
		netBalance: Number(summary.net_balance || 0),
		recordCount: Number(summary.record_count || 0)
	};
};

const getByCategory = async () => {
	const rows = await dashboardRepository.getByCategory();
	return rows.map((row) => ({
		category: row.category,
		total: Number(row.total || 0),
		count: Number(row.count || 0)
	}));
};

const getTrends = async (query) => {
	const validated = validateOrThrow(trendsQuerySchema, query, 'Invalid trend filters');

	const rows = await dashboardRepository.getTrends(validated.year);

	return {
		period: validated.period,
		year: validated.year,
		data: rows.map((row) => ({
			month: row.month.trim(),
			income: Number(row.income || 0),
			expense: Number(row.expense || 0)
		}))
	};
};

const getRecent = async (query) => {
	const validated = validateOrThrow(recentQuerySchema, query, 'Invalid recent query');
	const rows = await dashboardRepository.getRecent(validated.limit);

	return rows.map((row) => ({
		id: row.id,
		amount: Number(row.amount),
		type: row.type,
		date: row.date,
		notes: row.notes,
		categoryName: row.category_name,
		createdByName: row.created_by_name,
		createdAt: row.created_at
	}));
};

module.exports = {
	getSummary,
	getByCategory,
	getTrends,
	getRecent
};