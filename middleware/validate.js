/**
 * middleware/validate.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Tiny validation helpers used inside controllers.
 * Keeps validation logic in one place so controllers stay clean.
 * ─────────────────────────────────────────────────────────────────────────────
 */

const { RECORD_TYPES, ROLES, USER_STATUS } = require('../config/constants');

// Simple date format check: YYYY-MM-DD
function isValidDate(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const d = new Date(str);
  return d instanceof Date && !isNaN(d);
}

function isValidEmail(str) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str);
}
function validateCreateRecord(body) {
  const errors = [];
  const { amount, type, category, date } = body;

  if (amount === undefined || amount === null || amount === '')
    errors.push('amount is required');
  else if (typeof amount !== 'number' || isNaN(amount))
    errors.push('amount must be a number');
  else if (amount <= 0)
    errors.push('amount must be greater than 0');

  if (!type) errors.push('type is required');
  else if (!Object.values(RECORD_TYPES).includes(type))
    errors.push(`type must be one of: ${Object.values(RECORD_TYPES).join(', ')}`);

  if (!category || !category.trim())
    errors.push('category is required');

  if (!date) errors.push('date is required');
  else if (!isValidDate(date))
    errors.push('date must be a valid date in YYYY-MM-DD format');

  return errors;
}

function validateUpdateRecord(body) {
  const errors = [];
  const { amount, type, date } = body;

  if (amount !== undefined) {
    if (typeof amount !== 'number' || isNaN(amount))
      errors.push('amount must be a number');
    else if (amount <= 0)
      errors.push('amount must be greater than 0');
  }
  if (type !== undefined && !Object.values(RECORD_TYPES).includes(type))
    errors.push(`type must be one of: ${Object.values(RECORD_TYPES).join(', ')}`);

  if (date !== undefined && !isValidDate(date))
    errors.push('date must be a valid date in YYYY-MM-DD format');

  return errors;
}

// ── user validators ───────────────────────────────────────────────────────────

function validateRegister(body) {
  const errors = [];
  const { name, email, password } = body;

  if (!name || !name.trim())     errors.push('name is required');
  if (!email)                    errors.push('email is required');
  else if (!isValidEmail(email)) errors.push('email is not valid');
  if (!password)                 errors.push('password is required');
  else if (password.length < 6)  errors.push('password must be at least 6 characters');

  return errors;
}

function validateUpdateUser(body) {
  const errors = [];
  const { role, status } = body;

  if (role   !== undefined && !Object.values(ROLES).includes(role))
    errors.push(`role must be one of: ${Object.values(ROLES).join(', ')}`);
  if (status !== undefined && !Object.values(USER_STATUS).includes(status))
    errors.push(`status must be one of: ${Object.values(USER_STATUS).join(', ')}`);

  return errors;
}

module.exports = {
  validateCreateRecord,
  validateUpdateRecord,
  validateRegister,
  validateUpdateUser,
};
