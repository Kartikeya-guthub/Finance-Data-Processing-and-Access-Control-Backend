const sql = require('../config/db');

const findCategoryById = async (id) => {
	const [category] = await sql`
		SELECT id, name
		FROM categories
		WHERE id = ${id}
		LIMIT 1
	`;

	return category || null;
};

const createRecord = async ({ createdBy, amount, type, categoryId, date, notes }) => {
	const [record] = await sql`
		INSERT INTO financial_records (created_by, amount, type, category_id, date, notes, status)
		VALUES (${createdBy}, ${amount}, ${type}, ${categoryId}, ${date}, ${notes ?? null}, 'active')
		RETURNING id, created_by, amount, type, category_id, date, notes, status, created_at, updated_at
	`;

	return record || null;
};

const listActiveRecords = async ({ type, category_id, from, to, search, page = 1, limit = 20 }) => {
	const offset = (page - 1) * limit;
	const searchTerm = search ? `%${search}%` : null;

	const records = await sql`
		SELECT fr.id,
					 fr.created_by,
					 u.name AS created_by_name,
					 fr.amount,
					 fr.type,
					 fr.category_id,
					 c.name AS category_name,
					 fr.date,
					 fr.notes,
					 fr.status,
					 fr.created_at,
					 fr.updated_at
		FROM financial_records fr
		JOIN categories c ON c.id = fr.category_id
		JOIN users u ON u.id = fr.created_by
		WHERE fr.status = 'active'
		${type ? sql`AND fr.type = ${type}` : sql``}
		${category_id ? sql`AND fr.category_id = ${category_id}` : sql``}
		${from ? sql`AND fr.date >= ${from}` : sql``}
		${to ? sql`AND fr.date <= ${to}` : sql``}
		${searchTerm ? sql`AND fr.notes ILIKE ${searchTerm}` : sql``}
		ORDER BY fr.date DESC
		LIMIT ${limit} OFFSET ${offset}
	`;

	const [result] = await sql`
		SELECT COUNT(*) AS total
		FROM financial_records fr
		WHERE fr.status = 'active'
		${type ? sql`AND fr.type = ${type}` : sql``}
		${category_id ? sql`AND fr.category_id = ${category_id}` : sql``}
		${from ? sql`AND fr.date >= ${from}` : sql``}
		${to ? sql`AND fr.date <= ${to}` : sql``}
		${searchTerm ? sql`AND fr.notes ILIKE ${searchTerm}` : sql``}
	`;

	const total = Number(result?.total || 0);

	return {
		records,
		pagination: {
			total,
			page: Number(page),
			limit: Number(limit),
			totalPages: Math.ceil(total / Number(limit))
		}
	};
};

const findActiveRecordById = async (id) => {
	const [record] = await sql`
		SELECT fr.id,
					 fr.created_by,
					 u.name AS created_by_name,
					 fr.amount,
					 fr.type,
					 fr.category_id,
					 c.name AS category_name,
					 fr.date,
					 fr.notes,
					 fr.status,
					 fr.created_at,
					 fr.updated_at
		FROM financial_records fr
		JOIN categories c ON c.id = fr.category_id
		JOIN users u ON u.id = fr.created_by
		WHERE fr.id = ${id} AND fr.status = 'active'
		LIMIT 1
	`;

	return record || null;
};

const updateActiveRecord = async (id, { amount, type, categoryId, date, notes }) => {
	const [record] = await sql`
		UPDATE financial_records
		SET amount = ${amount},
				type = ${type},
				category_id = ${categoryId},
				date = ${date},
				notes = ${notes ?? null},
				updated_at = NOW()
		WHERE id = ${id} AND status = 'active'
		RETURNING id, created_by, amount, type, category_id, date, notes, status, created_at, updated_at
	`;

	return record || null;
};

const softDelete = async (id) => {
	const [record] = await sql`
		UPDATE financial_records
		SET status = 'deleted', updated_at = NOW()
		WHERE id = ${id} AND status = 'active'
		RETURNING id, created_by, amount, type, category_id, date, notes, status, created_at, updated_at
	`;

	return record || null;
};

module.exports = {
	findCategoryById,
	createRecord,
	listActiveRecords,
	findActiveRecordById,
	updateActiveRecord,
	softDelete
};