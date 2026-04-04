const fs = require('fs');
const path = require('path');
require('dotenv').config();
const sql = require('../config/db');

const schemaPath = path.resolve(__dirname, '../../database/schema.sql');
const schema = fs.readFileSync(schemaPath, 'utf8');

const run = async () => {
  await sql.begin(async (transaction) => {
    await transaction.unsafe(`
      DROP TABLE IF EXISTS audit_logs CASCADE;
      DROP TABLE IF EXISTS financial_records CASCADE;
      DROP TABLE IF EXISTS users CASCADE;
      DROP TABLE IF EXISTS categories CASCADE;
      DROP TABLE IF EXISTS roles CASCADE;
    `);

    await transaction.unsafe(schema);
  });

  console.log('Migration completed successfully');
  await sql.end({ timeout: 5 });
};

run().catch(async (error) => {
  console.error('Migration failed');
  console.error(error);
  await sql.end({ timeout: 5 }).catch(() => {});
  process.exit(1);
});
