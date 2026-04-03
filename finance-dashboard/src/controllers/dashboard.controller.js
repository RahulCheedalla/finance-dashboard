'use strict';

const { getDB } = require('../db');
const { ok, badRequest } = require('../utils/response');

function getSummary(req, res) {
  const db = getDB();
  const { date_from, date_to } = req.query;

  let where = 'WHERE 1=1';
  const params = [];
  if (date_from) { where += ' AND date >= ?'; params.push(date_from); }
  if (date_to)   { where += ' AND date <= ?'; params.push(date_to); }

  const totals = db.prepare(`
    SELECT
      COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 0) AS total_income,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expenses,
      COUNT(*) AS transaction_count,
      COUNT(CASE WHEN type = 'income'  THEN 1 END) AS income_count,
      COUNT(CASE WHEN type = 'expense' THEN 1 END) AS expense_count
    FROM transactions ${where}
  `).get(...params);

  totals.net_balance = +(totals.total_income - totals.total_expenses).toFixed(2);
  totals.total_income    = +totals.total_income.toFixed(2);
  totals.total_expenses  = +totals.total_expenses.toFixed(2);

  ok(res, totals);
}

function getCategoryBreakdown(req, res) {
  const db = getDB();
  const { type, date_from, date_to } = req.query;

  if (type && !['income', 'expense'].includes(type)) {
    return badRequest(res, 'type must be income or expense');
  }

  let where = 'WHERE 1=1';
  const params = [];
  if (type)      { where += ' AND type = ?';    params.push(type); }
  if (date_from) { where += ' AND date >= ?';   params.push(date_from); }
  if (date_to)   { where += ' AND date <= ?';   params.push(date_to); }

  const rows = db.prepare(`
    SELECT
      category,
      type,
      ROUND(SUM(amount), 2) AS total,
      COUNT(*) AS count,
      ROUND(AVG(amount), 2) AS average
    FROM transactions ${where}
    GROUP BY category, type
    ORDER BY total DESC
  `).all(...params);

  // Compute percentages per type
  const typeTotals = {};
  rows.forEach(r => {
    typeTotals[r.type] = (typeTotals[r.type] || 0) + r.total;
  });

  const result = rows.map(r => ({
    ...r,
    percentage: typeTotals[r.type]
      ? +((r.total / typeTotals[r.type]) * 100).toFixed(1)
      : 0
  }));

  ok(res, result);
}

function getMonthlyTrends(req, res) {
  const db = getDB();
  const { year, months = '12' } = req.query;

  let where = 'WHERE 1=1';
  const params = [];

  if (year) {
    if (!/^\d{4}$/.test(year)) return badRequest(res, 'year must be a 4-digit number');
    where += " AND strftime('%Y', date) = ?";
    params.push(year);
  } else {
    const m = parseInt(months);
    if (isNaN(m) || m < 1 || m > 36) return badRequest(res, 'months must be between 1 and 36');
    where += ` AND date >= date('now', '-${m} months')`;
  }

  const rows = db.prepare(`
    SELECT
      strftime('%Y-%m', date) AS month,
      ROUND(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 2) AS income,
      ROUND(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 2) AS expenses,
      ROUND(SUM(CASE WHEN type = 'income'  THEN amount ELSE -amount END), 2) AS net,
      COUNT(*) AS transaction_count
    FROM transactions ${where}
    GROUP BY month
    ORDER BY month ASC
  `).all(...params);

  ok(res, rows);
}

function getWeeklyTrends(req, res) {
  const db = getDB();

  const rows = db.prepare(`
    SELECT
      strftime('%Y-W%W', date) AS week,
      ROUND(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 2) AS income,
      ROUND(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 2) AS expenses,
      ROUND(SUM(CASE WHEN type = 'income'  THEN amount ELSE -amount END), 2) AS net,
      COUNT(*) AS transaction_count
    FROM transactions
    WHERE date >= date('now', '-12 weeks')
    GROUP BY week
    ORDER BY week ASC
  `).all();

  ok(res, rows);
}

function getRecentActivity(req, res) {
  const db = getDB();
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '10')));

  const transactions = db.prepare(`
    SELECT t.*, u.name AS user_name
    FROM transactions t
    JOIN users u ON t.user_id = u.id
    ORDER BY t.created_at DESC
    LIMIT ?
  `).all(limit);

  ok(res, transactions);
}

function getTopCategories(req, res) {
  const db = getDB();
  const { type = 'expense', limit: lim = '5' } = req.query;

  if (!['income', 'expense'].includes(type)) {
    return badRequest(res, 'type must be income or expense');
  }
  const limitNum = Math.min(20, Math.max(1, parseInt(lim)));

  const rows = db.prepare(`
    SELECT category, ROUND(SUM(amount), 2) AS total, COUNT(*) AS count
    FROM transactions
    WHERE type = ?
    GROUP BY category
    ORDER BY total DESC
    LIMIT ?
  `).all(type, limitNum);

  ok(res, rows);
}

module.exports = {
  getSummary, getCategoryBreakdown, getMonthlyTrends,
  getWeeklyTrends, getRecentActivity, getTopCategories
};
