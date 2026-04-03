'use strict';

function send(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(body);
}

function ok(res, data, meta = {}) {
  send(res, 200, { success: true, data, ...meta });
}

function created(res, data) {
  send(res, 201, { success: true, data });
}

function noContent(res) {
  res.writeHead(204);
  res.end();
}

function badRequest(res, message, errors = null) {
  const body = { success: false, message };
  if (errors) body.errors = errors;
  send(res, 400, body);
}

function unauthorized(res, message = 'Authentication required') {
  send(res, 401, { success: false, message });
}

function forbidden(res, message = 'Insufficient permissions') {
  send(res, 403, { success: false, message });
}

function notFound(res, message = 'Resource not found') {
  send(res, 404, { success: false, message });
}

function conflict(res, message) {
  send(res, 409, { success: false, message });
}

function serverError(res, message = 'Internal server error') {
  send(res, 500, { success: false, message });
}

module.exports = { ok, created, noContent, badRequest, unauthorized, forbidden, notFound, conflict, serverError };
