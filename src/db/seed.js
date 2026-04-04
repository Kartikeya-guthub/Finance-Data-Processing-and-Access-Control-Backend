const bcrypt = require('bcrypt');
require('dotenv').config();
const sql = require('../config/db');

const roleSeeds = [
  { name: 'viewer', description: 'Can only view dashboard data' },
  { name: 'analyst', description: 'Can view records and access insights' },
  { name: 'admin', description: 'Can create, update, and manage records and users' }
];

const categorySeeds = [
  'Salary',
  'Rent',
  'Food',
  'Transport',
  'Healthcare',
  'Entertainment',
  'Investment',
  'Tax'
];

const userSeeds = [
  {
    name: 'Admin User',
    email: 'admin@finance.com',
    password: 'Admin@123',
    role: 'admin'
  },
  {
    name: 'Analyst User',
    email: 'analyst@finance.com',
    password: 'Analyst@123',
    role: 'analyst'
  },
  {
    name: 'Viewer User',
    email: 'viewer@finance.com',
    password: 'Viewer@123',
    role: 'viewer'
  }
];

const financialRecordSeeds = [
  { amount: '5000.00', type: 'income', category: 'Salary', date: '2026-01-05', notes: 'January salary', userEmail: 'admin@finance.com' },
  { amount: '1450.00', type: 'expense', category: 'Rent', date: '2026-01-01', notes: 'January rent', userEmail: 'admin@finance.com' },
  { amount: '420.50', type: 'expense', category: 'Food', date: '2026-01-08', notes: 'Groceries and meals', userEmail: 'analyst@finance.com' },
  { amount: '120.00', type: 'expense', category: 'Transport', date: '2026-01-10', notes: 'Commuting', userEmail: 'viewer@finance.com' },
  { amount: '5000.00', type: 'income', category: 'Salary', date: '2026-02-05', notes: 'February salary', userEmail: 'admin@finance.com' },
  { amount: '1450.00', type: 'expense', category: 'Rent', date: '2026-02-01', notes: 'February rent', userEmail: 'admin@finance.com' },
  { amount: '310.00', type: 'expense', category: 'Healthcare', date: '2026-02-11', notes: 'Clinic visit', userEmail: 'analyst@finance.com' },
  { amount: '220.00', type: 'expense', category: 'Entertainment', date: '2026-02-15', notes: 'Weekend outing', userEmail: 'viewer@finance.com' },
  { amount: '5000.00', type: 'income', category: 'Salary', date: '2026-03-05', notes: 'March salary', userEmail: 'admin@finance.com' },
  { amount: '1450.00', type: 'expense', category: 'Rent', date: '2026-03-01', notes: 'March rent', userEmail: 'admin@finance.com' },
  { amount: '1800.00', type: 'income', category: 'Investment', date: '2026-03-12', notes: 'Dividend payout', userEmail: 'analyst@finance.com' },
  { amount: '275.00', type: 'expense', category: 'Tax', date: '2026-03-18', notes: 'Quarterly tax payment', userEmail: 'viewer@finance.com' },
  { amount: '5250.00', type: 'income', category: 'Salary', date: '2026-04-05', notes: 'April salary', userEmail: 'admin@finance.com' },
  { amount: '390.00', type: 'expense', category: 'Food', date: '2026-04-07', notes: 'Monthly groceries', userEmail: 'analyst@finance.com' },
  { amount: '160.00', type: 'expense', category: 'Transport', date: '2026-04-09', notes: 'Ride share and transit', userEmail: 'viewer@finance.com' }
];

const run = async () => {
  await sql.begin(async (transaction) => {
    for (const role of roleSeeds) {
      await transaction`
        INSERT INTO roles (name, description)
        VALUES (${role.name}, ${role.description})
        ON CONFLICT (name) DO NOTHING
      `;
    }

    for (const category of categorySeeds) {
      await transaction`
        INSERT INTO categories (name)
        VALUES (${category})
        ON CONFLICT (name) DO NOTHING
      `;
    }

    for (const user of userSeeds) {
      const [role] = await transaction`
        SELECT id
        FROM roles
        WHERE name = ${user.role}
      `;

      const existingUser = await transaction`
        SELECT id
        FROM users
        WHERE email = ${user.email}
      `;

      if (existingUser.length > 0) {
        continue;
      }

      const hash = await bcrypt.hash(user.password, 10);

      await transaction`
        INSERT INTO users (name, email, password_hash, role_id, status)
        VALUES (${user.name}, ${user.email}, ${hash}, ${role.id}, 'active')
      `;
    }

    for (const record of financialRecordSeeds) {
      const [user] = await transaction`
        SELECT id
        FROM users
        WHERE email = ${record.userEmail}
      `;

      const [category] = await transaction`
        SELECT id
        FROM categories
        WHERE name = ${record.category}
      `;

      const existingRecord = await transaction`
        SELECT id
        FROM financial_records
        WHERE created_by = ${user.id}
          AND amount = ${record.amount}::DECIMAL(15,2)
          AND type = ${record.type}
          AND category_id = ${category.id}
          AND date = ${record.date}::DATE
      `;

      if (existingRecord.length > 0) {
        continue;
      }

      await transaction`
        INSERT INTO financial_records (created_by, amount, type, category_id, date, notes, status)
        VALUES (${user.id}, ${record.amount}, ${record.type}, ${category.id}, ${record.date}, ${record.notes}, 'active')
      `;
    }
  });

  console.log('Seed completed successfully');
  await sql.end({ timeout: 5 });
};

run().catch(async (error) => {
  console.error('Seed failed');
  console.error(error);
  await sql.end({ timeout: 5 }).catch(() => {});
  process.exit(1);
});
