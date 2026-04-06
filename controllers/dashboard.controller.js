const db = require('../db/database');

// ── GET /dashboard/summary ────────────────────────────────────────────────────
function getSummary(req, res, next) {
  try {
    // COALESCE handles the case where no rows exist yet
    const row = db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 0) AS total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expenses,
        COUNT(*)                                                              AS total_records,
        COUNT(CASE WHEN type = 'income'  THEN 1 END)                        AS income_count,
        COUNT(CASE WHEN type = 'expense' THEN 1 END)                        AS expense_count
      FROM records
      WHERE is_deleted = 0
    `).get();

    const totalIncome   = row.total_income;
    const totalExpenses = row.total_expenses;

    res.json({
      success: true,
      data: {
        totalIncome,
        totalExpenses,
        netBalance:      +(totalIncome - totalExpenses).toFixed(2),
        totalRecords:    row.total_records,
        incomeCount:     row.income_count,
        expenseCount:    row.expense_count,
      },
    });
  } catch (err) { next(err); }
}

// ── GET /dashboard/recent ─────────────────────────────────────────────────────
function getRecentActivity(req, res, next) {
  try {
    const limit = Math.min(50, parseInt(req.query.limit) || 10);

    const recent = db.prepare(`
      SELECT r.id, r.amount, r.type, r.category, r.date, r.notes,
             u.name AS created_by_name, r.created_at
        FROM records r
        LEFT JOIN users u ON r.created_by = u.id
       WHERE r.is_deleted = 0
       ORDER BY r.created_at DESC
       LIMIT ?
    `).all(limit);

    res.json({ success: true, data: recent, count: recent.length });
  } catch (err) { next(err); }
}

// ── GET /dashboard/by-category ────────────────────────────────────────────────
function getByCategory(req, res, next) {
  try {
    const rows = db.prepare(`
      SELECT
        category,
        type,
        ROUND(SUM(amount), 2) AS total,
        COUNT(*)              AS count,
        ROUND(AVG(amount), 2) AS avg_amount,
        MIN(amount)           AS min_amount,
        MAX(amount)           AS max_amount
      FROM records
      WHERE is_deleted = 0
      GROUP BY category, type
      ORDER BY total DESC
    `).all();

    // Pivot into { category, income, expense } for easy frontend rendering
    const map = {};
    for (const r of rows) {
      if (!map[r.category]) map[r.category] = { category: r.category, income: 0, expense: 0, details: {} };
      map[r.category][r.type]        = r.total;
      map[r.category].details[r.type] = {
        count:      r.count,
        avg_amount: r.avg_amount,
        min_amount: r.min_amount,
        max_amount: r.max_amount,
      };
    }

    res.json({ success: true, data: Object.values(map), rawBreakdown: rows });
  } catch (err) { next(err); }
}

// ── GET /dashboard/trends ─────────────────────────────────────────────────────
function getMonthlyTrends(req, res, next) {
  try {
    const months = parseInt(req.query.months) || 12;   // default last 12 months

    const rows = db.prepare(`
      SELECT
        strftime('%Y-%m', date)       AS month,
        type,
        ROUND(SUM(amount), 2)         AS total,
        COUNT(*)                      AS count
      FROM records
      WHERE is_deleted = 0
        AND date >= date('now', '-' || ? || ' months')
      GROUP BY month, type
      ORDER BY month ASC
    `).all(months);

    // Pivot into { month, income, expense } rows
    const pivotMap = {};
    for (const r of rows) {
      if (!pivotMap[r.month]) pivotMap[r.month] = { month: r.month, income: 0, expense: 0, income_count: 0, expense_count: 0 };
      pivotMap[r.month][r.type]              = r.total;
      pivotMap[r.month][`${r.type}_count`]  = r.count;
    }

    const trends = Object.values(pivotMap).map(m => ({
      ...m,
      net: +(m.income - m.expense).toFixed(2),
    }));

    res.json({ success: true, data: trends, months });
  } catch (err) { next(err); }
}

// ── GET /dashboard/top-categories ────────────────────────────────────────────
function getTopCategories(req, res, next) {
  try {
    const topN = Math.min(10, parseInt(req.query.top) || 5);

    const top = db.prepare(`
      SELECT category,
             ROUND(SUM(amount), 2) AS total,
             COUNT(*)              AS count
        FROM records
       WHERE is_deleted = 0
         AND type       = 'expense'
       GROUP BY category
       ORDER BY total DESC
       LIMIT ?
    `).all(topN);

    res.json({ success: true, data: top });
  } catch (err) { next(err); }
}

module.exports = { getSummary, getRecentActivity, getByCategory, getMonthlyTrends, getTopCategories };


