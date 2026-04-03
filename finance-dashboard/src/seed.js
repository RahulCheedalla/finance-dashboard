'use strict';

const { getDB } = require('./db');
const { hashPassword } = require('./utils/crypto');
const { generateId } = require('./utils/id');

function seedDB() {
  const db = getDB();

  const count = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  if (count > 0) return;

  const users = [
    { name: 'Alice Admin',   email: 'admin@example.com',   role: 'admin',   password: 'Admin@123' },
    { name: 'Bob Analyst',   email: 'analyst@example.com', role: 'analyst', password: 'Analyst@123' },
    { name: 'Carol Viewer',  email: 'viewer@example.com',  role: 'viewer',  password: 'Viewer@123' },
  ];

  const insertUser = db.prepare(`
    INSERT INTO users (id, name, email, password, role, status)
    VALUES (?, ?, ?, ?, ?, 'active')
  `);

  const userIds = [];
  for (const u of users) {
    const id = generateId();
    insertUser.run(id, u.name, u.email, hashPassword(u.password), u.role);
    userIds.push(id);
  }

  // Seed sample transactions (linked to admin user)
  const adminId = userIds[0];
  const categories = ['Salary', 'Food', 'Rent', 'Transport', 'Entertainment', 'Healthcare', 'Utilities', 'Freelance'];
  const insertTx = db.prepare(`
    INSERT INTO transactions (id, user_id, amount, type, category, date, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const sampleTx = [
    [adminId, 5000, 'income',  'Salary',        '2025-01-05', 'Monthly salary'],
    [adminId, 1200, 'expense', 'Rent',           '2025-01-10', 'January rent'],
    [adminId,  300, 'expense', 'Food',           '2025-01-15', 'Groceries'],
    [adminId,  800, 'income',  'Freelance',      '2025-01-20', 'Side project payment'],
    [adminId,  150, 'expense', 'Transport',      '2025-01-22', 'Fuel'],
    [adminId, 5000, 'income',  'Salary',         '2025-02-05', 'Monthly salary'],
    [adminId,  200, 'expense', 'Entertainment',  '2025-02-12', 'Streaming subs'],
    [adminId,  400, 'expense', 'Healthcare',     '2025-02-18', 'Doctor visit'],
    [adminId, 5000, 'income',  'Salary',         '2025-03-05', 'Monthly salary'],
    [adminId,  120, 'expense', 'Utilities',      '2025-03-08', 'Electric bill'],
    [adminId, 1200, 'expense', 'Rent',           '2025-03-10', 'March rent'],
    [adminId, 1500, 'income',  'Freelance',      '2025-03-25', 'Design contract'],
  ];

  for (const tx of sampleTx) {
    insertTx.run(generateId(), ...tx);
  }

  console.log('Database seeded with demo data');
  console.log('  admin@example.com   / Admin@123');
  console.log('  analyst@example.com / Analyst@123');
  console.log('  viewer@example.com  / Viewer@123');
}

module.exports = { seedDB };
