const db = require('../db/database');
const { validateCreateRecord, validateUpdateRecord } = require('../middleware/validate');

// ── GET /records ──────────────────────────────────────────────────────────────
function getRecords(req, res, next) {
  try {
    const { type, category, from, to, page = 1, limit = 20 } = req.query;

    let sql    = `SELECT r.*, u.name AS created_by_name
                  FROM records r
                  LEFT JOIN users u ON r.created_by = u.id
                  WHERE r.is_deleted = 0`;
    const params = [];

    if (type)     { sql += ' AND r.type = ?';         params.push(type);     }
    if (category) { sql += ' AND r.category = ?';     params.push(category); }
    if (from)     { sql += ' AND r.date >= ?';         params.push(from);    }
    if (to)       { sql += ' AND r.date <= ?';         params.push(to);      }

    sql += ' ORDER BY r.date DESC, r.created_at DESC';

    // ── pagination ─────────────────────────────────────────────────────────
    const pageNum   = Math.max(1, parseInt(page)  || 1);
    const limitNum  = Math.min(100, Math.max(1, parseInt(limit) || 20));
    const offset    = (pageNum - 1) * limitNum;

    // total count for the same filter (no LIMIT/OFFSET)
    const countSql  = sql.replace(
      /SELECT r\.\*.*?FROM records r/s,
      'SELECT COUNT(*) AS cnt FROM records r'
    );
    const total = db.prepare(countSql).get(...params).cnt;

    sql += ' LIMIT ? OFFSET ?';
    params.push(limitNum, offset);

    const records = db.prepare(sql).all(...params);

    res.json({
      success: true,
      data:    records,
      pagination: {
        total,
        page:       pageNum,
        limit:      limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) { next(err); }
}

// ── GET /records/:id ──────────────────────────────────────────────────────────
function getRecordById(req, res, next) {
  try {
    const record = db.prepare(
      `SELECT r.*, u.name AS created_by_name
       FROM   records r
       LEFT JOIN users u ON r.created_by = u.id
       WHERE  r.id = ? AND r.is_deleted = 0`
    ).get(req.params.id);

    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found.' });
    }
    res.json({ success: true, data: record });
  } catch (err) { next(err); }
}

// ── POST /records  (Admin only) ───────────────────────────────────────────────
function createRecord(req, res, next) {
  try {
    const errors = validateCreateRecord(req.body);
    if (errors.length) return res.status(400).json({ success: false, errors });

    const { amount, type, category, date, notes } = req.body;

    const result = db.prepare(
      `INSERT INTO records (amount, type, category, date, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(amount, type, category.trim(), date, notes?.trim() || null, req.user.userId);

    const created = db.prepare(
      `SELECT r.*, u.name AS created_by_name
       FROM   records r
       LEFT JOIN users u ON r.created_by = u.id
       WHERE  r.id = ?`
    ).get(result.lastInsertRowid);

    res.status(201).json({ success: true, message: 'Record created.', data: created });
  } catch (err) { next(err); }
}

// ── PUT /records/:id  (Admin only) ────────────────────────────────────────────
function updateRecord(req, res, next) {
  try {
    const errors = validateUpdateRecord(req.body);
    if (errors.length) return res.status(400).json({ success: false, errors });

    const record = db.prepare(
      'SELECT * FROM records WHERE id = ? AND is_deleted = 0'
    ).get(req.params.id);

    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found.' });
    }

    const { amount, type, category, date, notes } = req.body;

    db.prepare(
      `UPDATE records
          SET amount     = ?,
              type       = ?,
              category   = ?,
              date       = ?,
              notes      = ?,
              updated_at = CURRENT_TIMESTAMP
        WHERE id = ?`
    ).run(
      amount   !== undefined ? amount              : record.amount,
      type     !== undefined ? type                : record.type,
      category !== undefined ? category.trim()     : record.category,
      date     !== undefined ? date                : record.date,
      notes    !== undefined ? notes?.trim() || null : record.notes,
      req.params.id
    );

    const updated = db.prepare(
      `SELECT r.*, u.name AS created_by_name
       FROM   records r
       LEFT JOIN users u ON r.created_by = u.id
       WHERE  r.id = ?`
    ).get(req.params.id);

    res.json({ success: true, message: 'Record updated.', data: updated });
  } catch (err) { next(err); }
}

// ── DELETE /records/:id  (Admin only – soft delete) ───────────────────────────
function deleteRecord(req, res, next) {
  try {
    const result = db.prepare(
      `UPDATE records
          SET is_deleted = 1, updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND is_deleted = 0`
    ).run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ success: false, message: 'Record not found.' });
    }
    res.json({ success: true, message: 'Record deleted.' });
  } catch (err) { next(err); }
}

module.exports = { getRecords, getRecordById, createRecord, updateRecord, deleteRecord };

