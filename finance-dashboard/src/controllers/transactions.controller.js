'use strict';

const { getDB } = require('../db');
const { generateId } = require('../utils/id');
const { validate } = require('../utils/validate');
const { ok, created, noContent, badRequest, notFound, forbidden } = require('../utils/response');

const VALID_CATEGORIES = [
  'Salary', 'Freelance', 'Investment', 'Gift', 'Other Income',
  'Food', 'Rent', 'Transport', 'Entertainment', 'Healthcare',
  'Utilities', 'Education', 'Shopping', 'Travel', 'Other Expense'
];

function listTransactions(req, res) {
  const db = getDB();
  const {
    type, category, date_from, date_to,
    page = '1', limit = '20', sort = 'date', order = 'desc'
  } = req.query;

  let sql = 'SELECT t.*, u.name as user_name FROM transactions t JOIN users u ON t.user_id = u.id WHERE 1=1';
  const params = [];

  // Viewers and analysts see all; admins too
  if (type)      { sql += ' AND t.type = ?';      params.push(type); }
  if (category)  { sql += ' AND t.category = ?';  params.push(category); }
  if (date_from) { sql += ' AND t.date >= ?';     params.push(date_from); }
  if (date_to)   { sql += ' AND t.date <= ?';     params.push(date_to); }

  const countSql = sql.replace('SELECT t.*, u.name as user_name', 'SELECT COUNT(*) as c');
  const total = db.prepare(countSql).get(...params).c;

  const allowedSort  = ['date', 'amount', 'created_at', 'category', 'type'];
  const allowedOrder = ['asc', 'desc'];
  const safeSort  = allowedSort.includes(sort)   ? `t.${sort}` : 't.date';
  const safeOrder = allowedOrder.includes(order) ? order       : 'desc';

  const pageNum  = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
  sql += ` ORDER BY ${safeSort} ${safeOrder} LIMIT ? OFFSET ?`;
  params.push(limitNum, (pageNum - 1) * limitNum);

  const transactions = db.prepare(sql).all(...params);
  ok(res, transactions, {
    pagination: { total, page: pageNum, limit: limitNum, pages: Math.ceil(total / limitNum) }
  });
}

function getTransaction(req, res) {
  const db = getDB();
  const tx = db.prepare(
    'SELECT t.*, u.name as user_name FROM transactions t JOIN users u ON t.user_id = u.id WHERE t.id = ?'
  ).get(req.params.id);
  if (!tx) return notFound(res, 'Transaction not found');
  ok(res, tx);
}

function createTransaction(req, res) {
  const errors = validate({
    amount:   { required: true, type: 'number', min: 0.01 },
    type:     { required: true, type: 'string', enum: ['income', 'expense'] },
    category: { required: true, type: 'string', enum: VALID_CATEGORIES },
    date:     { required: true, type: 'string', date: true },
    notes:    { type: 'string', maxLength: 500 },
  }, req.body);
  if (errors.length) return badRequest(res, 'Validation failed', errors);

  const db = getDB();
  const id = generateId();
  db.prepare(`
    INSERT INTO transactions (id, user_id, amount, type, category, date, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.user.id, req.body.amount, req.body.type, req.body.category, req.body.date, req.body.notes || null);

  const tx = db.prepare('SELECT * FROM transactions WHERE id = ?').get(id);
  created(res, tx);
}

function updateTransaction(req, res) {
  const db = getDB();
  const tx = db.prepare('SELECT * FROM transactions WHERE id = ?').get(req.params.id);
  if (!tx) return notFound(res, 'Transaction not found');

  // Analysts can only edit their own transactions; admins can edit any
  if (req.user.role === 'analyst' && tx.user_id !== req.user.id) {
    return forbidden(res, 'You can only edit your own transactions');
  }

  const errors = validate({
    amount:   { type: 'number', min: 0.01 },
    type:     { type: 'string', enum: ['income', 'expense'] },
    category: { type: 'string', enum: VALID_CATEGORIES },
    date:     { type: 'string', date: true },
    notes:    { type: 'string', maxLength: 500 },
  }, req.body);
  if (errors.length) return badRequest(res, 'Validation failed', errors);

  const amount   = req.body.amount   ?? tx.amount;
  const type     = req.body.type     ?? tx.type;
  const category = req.body.category ?? tx.category;
  const date     = req.body.date     ?? tx.date;
  const notes    = req.body.notes    !== undefined ? req.body.notes : tx.notes;

  db.prepare(`
    UPDATE transactions
    SET amount = ?, type = ?, category = ?, date = ?, notes = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(amount, type, category, date, notes, req.params.id);

  const updated = db.prepare('SELECT * FROM transactions WHERE id = ?').get(req.params.id);
  ok(res, updated);
}

function deleteTransaction(req, res) {
  const db = getDB();
  const tx = db.prepare('SELECT * FROM transactions WHERE id = ?').get(req.params.id);
  if (!tx) return notFound(res, 'Transaction not found');

  // Analysts can only delete their own; admins can delete any
  if (req.user.role === 'analyst' && tx.user_id !== req.user.id) {
    return forbidden(res, 'You can only delete your own transactions');
  }

  db.prepare('DELETE FROM transactions WHERE id = ?').run(req.params.id);
  noContent(res);
}

function getCategories(req, res) {
  ok(res, VALID_CATEGORIES);
}

module.exports = { listTransactions, getTransaction, createTransaction, updateTransaction, deleteTransaction, getCategories };
