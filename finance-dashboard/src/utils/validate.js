'use strict';

function validate(rules, data) {
  const errors = [];

  for (const [field, checks] of Object.entries(rules)) {
    const value = data[field];

    if (checks.required && (value === undefined || value === null || value === '')) {
      errors.push({ field, message: `${field} is required` });
      continue;
    }
    if (value === undefined || value === null || value === '') continue;

    if (checks.type === 'string' && typeof value !== 'string') {
      errors.push({ field, message: `${field} must be a string` });
    }
    if (checks.type === 'number' && (typeof value !== 'number' || isNaN(value))) {
      errors.push({ field, message: `${field} must be a number` });
    }
    if (checks.minLength && typeof value === 'string' && value.length < checks.minLength) {
      errors.push({ field, message: `${field} must be at least ${checks.minLength} characters` });
    }
    if (checks.maxLength && typeof value === 'string' && value.length > checks.maxLength) {
      errors.push({ field, message: `${field} must be at most ${checks.maxLength} characters` });
    }
    if (checks.min && typeof value === 'number' && value < checks.min) {
      errors.push({ field, message: `${field} must be at least ${checks.min}` });
    }
    if (checks.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      errors.push({ field, message: `${field} must be a valid email` });
    }
    if (checks.enum && !checks.enum.includes(value)) {
      errors.push({ field, message: `${field} must be one of: ${checks.enum.join(', ')}` });
    }
    if (checks.date && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      errors.push({ field, message: `${field} must be a valid date (YYYY-MM-DD)` });
    }
    if (checks.password) {
      if (value.length < 8) errors.push({ field, message: 'password must be at least 8 characters' });
    }
  }

  return errors;
}

module.exports = { validate };
