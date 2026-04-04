const postgres = require('postgres');

const sql = postgres(process.env.DATABASE_URL, {
	max: 10,
	idle_timeout: 20
});

module.exports = sql;