'use strict';

function getDocs() {
  return {
    title: "Finance Dashboard API",
    version: "1.0.0",
    description: "Role-based finance records management backend. Zero npm dependencies — built on Node.js 22 built-ins.",
    base_url: "http://localhost:3000",
    authentication: {
      type: "Bearer JWT",
      header: "Authorization: Bearer <token>",
      note: "Obtain token via POST /api/auth/login"
    },
    roles: {
      admin:   "Full access: manage users, all transactions, all dashboard analytics",
      analyst: "Read all data, create/edit/delete own transactions, all analytics",
      viewer:  "Read transactions, view summary and recent activity only"
    },
    demo_credentials: [
      { email: "admin@example.com",   password: "Admin@123",   role: "admin" },
      { email: "analyst@example.com", password: "Analyst@123", role: "analyst" },
      { email: "viewer@example.com",  password: "Viewer@123",  role: "viewer" }
    ],
    endpoints: {
      health: {
        "GET /api/health": { description: "Health check", auth: false }
      },
      auth: {
        "POST /api/auth/login": {
          description: "Login and receive JWT",
          auth: false,
          body: { email: "string (required)", password: "string (required)" },
          response: { token: "string", user: { id: "uuid", name: "string", email: "string", role: "string" } }
        },
        "GET /api/auth/me": {
          description: "Get current authenticated user",
          auth: true,
          roles: ["admin", "analyst", "viewer"]
        },
        "PATCH /api/auth/change-password": {
          description: "Change own password",
          auth: true,
          roles: ["admin", "analyst", "viewer"],
          body: { currentPassword: "string (required)", newPassword: "string (required, min 8 chars)" }
        }
      },
      users: {
        "GET /api/users": {
          description: "List all users with pagination",
          auth: true,
          roles: ["admin"],
          query: { role: "admin|analyst|viewer", status: "active|inactive", page: "number", limit: "number" }
        },
        "POST /api/users": {
          description: "Create a new user",
          auth: true,
          roles: ["admin"],
          body: { name: "string (required)", email: "string (required)", password: "string (required, min 8)", role: "admin|analyst|viewer (required)" }
        },
        "GET /api/users/:id": {
          description: "Get a specific user by ID",
          auth: true,
          roles: ["admin"]
        },
        "PATCH /api/users/:id": {
          description: "Update user name, role, or status",
          auth: true,
          roles: ["admin"],
          body: { name: "string", role: "admin|analyst|viewer", status: "active|inactive" }
        },
        "DELETE /api/users/:id": {
          description: "Delete a user (cannot delete self)",
          auth: true,
          roles: ["admin"]
        }
      },
      transactions: {
        "GET /api/transactions": {
          description: "List transactions with filters and pagination",
          auth: true,
          roles: ["admin", "analyst", "viewer"],
          query: {
            type: "income|expense",
            category: "string",
            date_from: "YYYY-MM-DD",
            date_to: "YYYY-MM-DD",
            sort: "date|amount|category|type|created_at",
            order: "asc|desc",
            page: "number",
            limit: "number (max 100)"
          }
        },
        "POST /api/transactions": {
          description: "Create a new transaction",
          auth: true,
          roles: ["admin", "analyst"],
          body: {
            amount: "number > 0 (required)",
            type: "income|expense (required)",
            category: "string from valid list (required)",
            date: "YYYY-MM-DD (required)",
            notes: "string (optional, max 500)"
          }
        },
        "GET /api/transactions/categories": {
          description: "Get list of valid categories",
          auth: true,
          roles: ["admin", "analyst", "viewer"]
        },
        "GET /api/transactions/:id": {
          description: "Get a specific transaction",
          auth: true,
          roles: ["admin", "analyst", "viewer"]
        },
        "PATCH /api/transactions/:id": {
          description: "Update a transaction (analysts: own only; admins: any)",
          auth: true,
          roles: ["admin", "analyst"],
          body: { amount: "number", type: "income|expense", category: "string", date: "YYYY-MM-DD", notes: "string" }
        },
        "DELETE /api/transactions/:id": {
          description: "Delete a transaction (analysts: own only; admins: any)",
          auth: true,
          roles: ["admin", "analyst"]
        }
      },
      dashboard: {
        "GET /api/dashboard/summary": {
          description: "Total income, expenses, net balance, and counts",
          auth: true,
          roles: ["admin", "analyst", "viewer"],
          query: { date_from: "YYYY-MM-DD", date_to: "YYYY-MM-DD" }
        },
        "GET /api/dashboard/categories": {
          description: "Per-category breakdown with percentage share",
          auth: true,
          roles: ["admin", "analyst"],
          query: { type: "income|expense", date_from: "YYYY-MM-DD", date_to: "YYYY-MM-DD" }
        },
        "GET /api/dashboard/trends/monthly": {
          description: "Monthly income vs expense trends",
          auth: true,
          roles: ["admin", "analyst"],
          query: { year: "YYYY (optional)", months: "1-36 (default 12)" }
        },
        "GET /api/dashboard/trends/weekly": {
          description: "Weekly trends for the last 12 weeks",
          auth: true,
          roles: ["admin", "analyst"]
        },
        "GET /api/dashboard/recent": {
          description: "Most recent transactions",
          auth: true,
          roles: ["admin", "analyst", "viewer"],
          query: { limit: "number (max 50, default 10)" }
        },
        "GET /api/dashboard/top-categories": {
          description: "Top spending or earning categories",
          auth: true,
          roles: ["admin", "analyst"],
          query: { type: "income|expense (default expense)", limit: "number (max 20, default 5)" }
        }
      }
    },
    error_format: {
      success: false,
      message: "Human-readable error description",
      errors: "[array of field-level validation errors, when applicable]"
    },
    status_codes: {
      200: "OK",
      201: "Created",
      204: "No Content (successful delete)",
      400: "Bad Request / Validation Error",
      401: "Unauthorized (missing or invalid token)",
      403: "Forbidden (insufficient role)",
      404: "Not Found",
      409: "Conflict (e.g. duplicate email)",
      500: "Internal Server Error"
    }
  };
}

module.exports = { getDocs };
