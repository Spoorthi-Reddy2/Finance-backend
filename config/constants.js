/**
 * config/constants.js
 * Centralised place for magic strings so nothing is scattered around.
 */

const ROLES = Object.freeze({
  VIEWER:  'viewer',
  ANALYST: 'analyst',
  ADMIN:   'admin',
});

const RECORD_TYPES = Object.freeze({
  INCOME:  'income',
  EXPENSE: 'expense',
});

const USER_STATUS = Object.freeze({
  ACTIVE:   'active',
  INACTIVE: 'inactive',
});

module.exports = { ROLES, RECORD_TYPES, USER_STATUS };
