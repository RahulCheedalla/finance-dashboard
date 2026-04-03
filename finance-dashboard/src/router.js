'use strict';

const { authenticate, adminOnly, analystOrAbove, anyRole } = require('./middleware/auth');
const authCtrl   = require('./controllers/auth.controller');
const usersCtrl  = require('./controllers/users.controller');
const txCtrl     = require('./controllers/transactions.controller');
const dashCtrl   = require('./controllers/dashboard.controller');
const { notFound, serverError, ok } = require('./utils/response');
const { getDocs } = require('./docs');

// Lightweight middleware chain runner
function chain(...fns) {
  return (req, res) => {
    let i = 0;
    function next() {
      if (i >= fns.length) return;
      const fn = fns[i++];
      try { fn(req, res, next); } catch (err) {
        console.error(err);
        serverError(res);
      }
    }
    next();
  };
}

// Simple path param extraction: /users/:id -> { id: 'abc' }
function matchRoute(pattern, path) {
  const patternParts = pattern.split('/');
  const pathParts    = path.split('/');
  if (patternParts.length !== pathParts.length) return null;
  const params = {};
  for (let i = 0; i < patternParts.length; i++) {
    if (patternParts[i].startsWith(':')) {
      params[patternParts[i].slice(1)] = decodeURIComponent(pathParts[i]);
    } else if (patternParts[i] !== pathParts[i]) {
      return null;
    }
  }
  return params;
}

const routes = [
  // Health & docs
  { method: 'GET',    path: '/api/health', handler: (req, res) => ok(res, { status: 'ok', timestamp: new Date().toISOString() }) },
  { method: 'GET',    path: '/api/docs',   handler: (req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(getDocs(), null, 2));
    }
  },

  // Auth
  { method: 'POST',   path: '/api/auth/login',           handler: chain(authCtrl.login) },
  { method: 'GET',    path: '/api/auth/me',              handler: chain(authenticate, authCtrl.me) },
  { method: 'PATCH',  path: '/api/auth/change-password', handler: chain(authenticate, authCtrl.changePassword) },

  // Users (admin only for write; admin for reads too)
  { method: 'GET',    path: '/api/users',      handler: chain(authenticate, adminOnly, usersCtrl.listUsers) },
  { method: 'POST',   path: '/api/users',      handler: chain(authenticate, adminOnly, usersCtrl.createUser) },
  { method: 'GET',    path: '/api/users/:id',  handler: chain(authenticate, adminOnly, usersCtrl.getUser) },
  { method: 'PATCH',  path: '/api/users/:id',  handler: chain(authenticate, adminOnly, usersCtrl.updateUser) },
  { method: 'DELETE', path: '/api/users/:id',  handler: chain(authenticate, adminOnly, usersCtrl.deleteUser) },

  // Transactions
  { method: 'GET',    path: '/api/transactions',      handler: chain(authenticate, anyRole,         txCtrl.listTransactions) },
  { method: 'POST',   path: '/api/transactions',      handler: chain(authenticate, analystOrAbove,  txCtrl.createTransaction) },
  { method: 'GET',    path: '/api/transactions/categories', handler: chain(authenticate, anyRole,   txCtrl.getCategories) },
  { method: 'GET',    path: '/api/transactions/:id',  handler: chain(authenticate, anyRole,         txCtrl.getTransaction) },
  { method: 'PATCH',  path: '/api/transactions/:id',  handler: chain(authenticate, analystOrAbove,  txCtrl.updateTransaction) },
  { method: 'DELETE', path: '/api/transactions/:id',  handler: chain(authenticate, analystOrAbove,  txCtrl.deleteTransaction) },

  // Dashboard (analyst + admin can see breakdowns; viewers see summary only)
  { method: 'GET', path: '/api/dashboard/summary',           handler: chain(authenticate, anyRole,         dashCtrl.getSummary) },
  { method: 'GET', path: '/api/dashboard/categories',        handler: chain(authenticate, analystOrAbove,  dashCtrl.getCategoryBreakdown) },
  { method: 'GET', path: '/api/dashboard/trends/monthly',    handler: chain(authenticate, analystOrAbove,  dashCtrl.getMonthlyTrends) },
  { method: 'GET', path: '/api/dashboard/trends/weekly',     handler: chain(authenticate, analystOrAbove,  dashCtrl.getWeeklyTrends) },
  { method: 'GET', path: '/api/dashboard/recent',            handler: chain(authenticate, anyRole,         dashCtrl.getRecentActivity) },
  { method: 'GET', path: '/api/dashboard/top-categories',    handler: chain(authenticate, analystOrAbove,  dashCtrl.getTopCategories) },
];

function router(req, res) {
  for (const route of routes) {
    if (route.method !== req.method) continue;
    const params = matchRoute(route.path, req.path);
    if (params !== null) {
      req.params = params;
      try {
        route.handler(req, res);
      } catch (err) {
        console.error(err);
        serverError(res);
      }
      return;
    }
  }
  notFound(res, `Cannot ${req.method} ${req.path}`);
}

module.exports = { router };
