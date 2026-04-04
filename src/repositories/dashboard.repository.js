const sql = require('../config/db');

const getSummary = async () => {
	const [summary] = await sql`
		SELECT
			COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
			COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expenses,
			COALESCE(
				SUM(
					CASE
						WHEN type = 'income' THEN amount
						WHEN type = 'expense' THEN -amount
						ELSE 0
					END
				),
				0
			) AS net_balance,
			COUNT(*) AS record_count
		FROM financial_records
		WHERE status = 'active'
	`;

	return summary;
};

const getByCategory = async () => {
	return sql`
		SELECT
			c.name AS category,
			COALESCE(SUM(r.amount), 0) AS total,
			COUNT(*) AS count
		FROM financial_records r
		JOIN categories c ON r.category_id = c.id
		WHERE r.status = 'active'
		GROUP BY c.name
		ORDER BY total DESC
	`;
};

const getTrends = async (year) => {
	return sql`
		SELECT
			TO_CHAR(DATE_TRUNC('month', date), 'Month') AS month,
			COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
			COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense
		FROM financial_records
		WHERE status = 'active'
			AND EXTRACT(YEAR FROM date) = ${year}
		GROUP BY DATE_TRUNC('month', date)
		ORDER BY DATE_TRUNC('month', date)
	`;
};

const getRecent = async (limit) => {
	return sql`
		SELECT
			fr.id,
			fr.amount,
			fr.type,
			fr.date,
			fr.notes,
			fr.created_at,
			c.name AS category_name,
			u.name AS created_by_name
		FROM financial_records fr
		JOIN categories c ON fr.category_id = c.id
		JOIN users u ON fr.created_by = u.id
		WHERE fr.status = 'active'
		ORDER BY fr.date DESC, fr.created_at DESC
		LIMIT ${limit}
	`;
};

module.exports = {
	getSummary,
	getByCategory,
	getTrends,
	getRecent
};