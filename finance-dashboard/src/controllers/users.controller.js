'use strict';

const { getDB } = require('../db');
const { hashPassword } = require('../utils/crypto');
const { generateId } = require('../utils/id');
const { validate } = require('../utils/validate');
const { ok, created, noContent, badRequest, notFound, conflict } = require('../utils/response');

function listUsers(req, res) {
  const db = getDB();
  const { role, status, page = '1', limit = '20' } = req.query;

  let sql = 'SELECT id, name, email, role, status, created_at FROM users WHERE 1=1';
  const params = [];

  if (role)   { sql += ' AND role = ?';   params.push(role); }
  if (status) { sql += ' AND status = ?'; params.push(status); }

  const total = db.prepare(sql.replace('SELECT id, name, email, role, status, created_at', 'SELECT COUNT(*) as c')).get(...params).c;

  const pageNum  = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(limitNum, (pageNum - 1) * limitNum);

  const users = db.prepare(sql).all(...params);
  ok(res, users, { pagination: { total, page: pageNum, limit: limitNum, pages: Math.ceil(total / limitNum) } });
}

function getUser(req, res) {
  const db = getDB();
  const user = db.prepare('SELECT id, name, email, role, status, created_at FROM users WHERE id = ?').get(req.params.id);
  if (!user) return notFound(res, 'User not found');
  ok(res, user);
}

function createUser(req, res) {
  const errors = validate({
    name:     { required: true, type: 'string', minLength: 2, maxLength: 100 },
    email:    { required: true, type: 'string', email: true },
    password: { required: true, type: 'string', password: true },
    role:     { required: true, type: 'string', enum: ['admin', 'analyst', 'viewer'] },
  }, req.body);
  if (errors.length) return badRequest(res, 'Validation failed', errors);

  const db = getDB();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(req.body.email);
  if (existing) return conflict(res, 'Email already in use');

  const id = generateId();
  db.prepare(`
    INSERT INTO users (id, name, email, password, role, status)
    VALUES (?, ?, ?, ?, ?, 'active')
  `).run(id, req.body.name, req.body.email, hashPassword(req.body.password), req.body.role);

  const user = db.prepare('SELECT id, name, email, role, status, created_at FROM users WHERE id = ?').get(id);
  created(res, user);
}

function updateUser(req, res) {
  const db = getDB();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return notFound(res, 'User not found');

  const errors = validate({
    name:   { type: 'string', minLength: 2, maxLength: 100 },
    role:   { type: 'string', enum: ['admin', 'analyst', 'viewer'] },
    status: { type: 'string', enum: ['active', 'inactive'] },
  }, req.body);
  if (errors.length) return badRequest(res, 'Validation failed', errors);

  const name   = req.body.name   ?? user.name;
  const role   = req.body.role   ?? user.role;
  const status = req.body.status ?? user.status;

  db.prepare(`UPDATE users SET name = ?, role = ?, status = ?, updated_at = datetime('now') WHERE id = ?`)
    .run(name, role, status, req.params.id);

  const updated = db.prepare('SELECT id, name, email, role, status, created_at FROM users WHERE id = ?').get(req.params.id);
  ok(res, updated);
}

function deleteUser(req, res) {
  const db = getDB();
  // Prevent self-deletion
  if (req.params.id === req.user.id) return badRequest(res, 'Cannot delete your own account');

  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(req.params.id);
  if (!user) return notFound(res, 'User not found');

  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  noContent(res);
}

module.exports = { listUsers, getUser, createUser, updateUser, deleteUser };
