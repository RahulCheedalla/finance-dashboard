'use strict';

const { verifyToken } = require('../utils/crypto');
const { getDB } = require('../db');
const { unauthorized, forbidden } = require('../utils/response');

function authenticate(req, res, next) {
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) return unauthorized(res);

  const payload = verifyToken(token);
  if (!payload) return unauthorized(res, 'Invalid or expired token');

  const db = getDB();
  const user = db.prepare('SELECT id, name, email, role, status FROM users WHERE id = ?').get(payload.sub);

  if (!user) return unauthorized(res, 'User no longer exists');
  if (user.status === 'inactive') return forbidden(res, 'Account is inactive');

  req.user = user;
  next();
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return unauthorized(res);
    if (!roles.includes(req.user.role)) {
      return forbidden(res, `Role '${req.user.role}' is not allowed to perform this action`);
    }
    next();
  };
}

// Convenience role guards
const adminOnly    = authorize('admin');
const analystOrAbove = authorize('admin', 'analyst');
const anyRole      = authorize('admin', 'analyst', 'viewer');

module.exports = { authenticate, authorize, adminOnly, analystOrAbove, anyRole };
