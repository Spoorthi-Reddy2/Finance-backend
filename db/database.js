/**
 * db/database.js
 * SQLite via sql.js (pure-JS, no native compile).
 * Exposes prepare().get() / .all() / .run() API — same shape as better-sqlite3.
 */

const initSqlJs = require('sql.js');
const bcrypt    = require('bcryptjs');
const fs        = require('fs');
const path      = require('path');
const DB_PATH = path.join(__dirname, '..', 'finance.db');
let db;

function save() {
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

function rowsToObjects(result) {
  if (!result || result.length === 0) return [];
  const { columns, values } = result[0];
  return values.map(row => {
    const obj = {};
    columns.forEach((col, i) => { obj[col] = row[i]; });
    return obj;
  });
}

function prepare(sql) {
  return {
    get(...params) {
      const res = db.exec(sql, params.flat());
      return rowsToObjects(res)[0];
    },
    all(...params) {
      const res = db.exec(sql, params.flat());
      return rowsToObjects(res);
    },
    run(...params) {
      db.run(sql, params.flat());
      const lastInsertRowid = db.exec('SELECT last_insert_rowid() AS id')[0]?.values[0][0] ?? null;
      const changes         = db.getRowsModified();
      save();
      return { lastInsertRowid, changes };
    },
  };
}

async function initDb() {
  const SQL = await initSqlJs();
  db = fs.existsSync(DB_PATH)
    ? new SQL.Database(fs.readFileSync(DB_PATH))
    : new SQL.Database();

  db.run('PRAGMA foreign_keys = ON;');

  db.run(`CREATE TABLE IF NOT EXISTS users (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    email      TEXT UNIQUE NOT NULL,
    password   TEXT NOT NULL,
    role       TEXT NOT NULL DEFAULT 'viewer',
    status     TEXT NOT NULL DEFAULT 'active',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );`);

  db.run(`CREATE TABLE IF NOT EXISTS records (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    amount     REAL NOT NULL,
    type       TEXT NOT NULL,
    category   TEXT NOT NULL,
    date       TEXT NOT NULL,
    notes      TEXT,
    created_by INTEGER REFERENCES users(id),
    is_deleted INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );`);

  db.run('CREATE INDEX IF NOT EXISTS idx_records_type     ON records(type);');
  db.run('CREATE INDEX IF NOT EXISTS idx_records_category ON records(category);');
  db.run('CREATE INDEX IF NOT EXISTS idx_records_date     ON records(date);');
  db.run('CREATE INDEX IF NOT EXISTS idx_records_deleted  ON records(is_deleted);');
  save();

  const cnt = db.exec('SELECT COUNT(*) AS c FROM users')[0]?.values[0][0] ?? 0;
  if (cnt === 0) {
    const hashed = bcrypt.hashSync('Admin@123', 12);
    db.run(`INSERT INTO users (name,email,password,role) VALUES (?,?,?,'admin')`,
           ['Super Admin','admin@zorvyn.com', hashed]);
    const today = new Date().toISOString().slice(0,10);
    for (const [a,t,c,d,n] of [
      [120000,'income','Salary',today,'April salary'],
      [15000,'expense','Rent',today,'Monthly rent'],
      [3500,'expense','Food',today,'Groceries'],
      [8000,'expense','Utilities',today,'Electricity + internet'],
      [20000,'income','Freelance',today,'Client project payment'],
      [2500,'expense','Transport',today,'Petrol & cab'],
    ]) db.run('INSERT INTO records(amount,type,category,date,notes,created_by) VALUES(?,?,?,?,?,1)',[a,t,c,d,n]);
    save();
    console.log('✅  DB seeded.  admin@zorvyn.com / Admin@123');
  }
  console.log('✅  Database ready.');
}

module.exports = { prepare, initDb };
