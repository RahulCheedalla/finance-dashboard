'use strict';

const { getDB } = require('../db');
const { verifyPassword, signToken, hashPassword } = require('../utils/crypto');
const { validate } = require('../utils/validate');
const { ok, badRequest, unauthorized } = require('../utils/response');

function login(req, res) {
  const errors = validate({
    email:    { required: true, type: 'string', email: true },
    password: { required: true, type: 'string' },
  }, req.body);

  if (errors.length) return badRequest(res, 'Validation failed', errors);

  const { email, password } = req.body;
  const db = getDB();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

  if (!user || !verifyPassword(password, user.password)) {
    return unauthorized(res, 'Invalid email or password');
  }
  if (user.status === 'inactive') {
    return unauthorized(res, 'Account is inactive. Contact an admin.');
  }

  const token = signToken({ sub: user.id, role: user.role });

  ok(res, {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  });
}

function me(req, res) {
  ok(res, req.user);
}

function changePassword(req, res) {
  const errors = validate({
    currentPassword: { required: true, type: 'string' },
    newPassword:     { required: true, type: 'string', password: true },
  }, req.body);
  if (errors.length) return badRequest(res, 'Validation failed', errors);

  const db = getDB();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);

  if (!verifyPassword(req.body.currentPassword, user.password)) {
    return badRequest(res, 'Current password is incorrect');
  }

  db.prepare(`UPDATE users SET password = ?, updated_at = datetime('now') WHERE id = ?`)
    .run(hashPassword(req.body.newPassword), req.user.id);

  ok(res, { message: 'Password updated successfully' });
}

module.exports = { login, me, changePassword };
