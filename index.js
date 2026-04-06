require('dotenv').config();
const express  = require('express');
const cors     = require('cors');
const morgan   = require('morgan');
const { initDb } = require('./db/database');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(morgan('dev'));

app.get('/health', (_req, res) => {
  res.json({ success: true, service: 'Finance Backend API', version: '1.0.0', timestamp: new Date().toISOString() });
});

app.use('/auth',      require('./routes/auth.routes'));
app.use('/users',     require('./routes/users.routes'));
app.use('/records',   require('./routes/records.routes'));
app.use('/dashboard', require('./routes/dashboard.routes'));

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.originalUrl} not found.` });
});

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('[ERROR]', err.message);
  res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' ? 'Internal server error.' : err.message,
  });
});

const PORT = process.env.PORT || 3000;

initDb().then(() => {
  app.listen(PORT, () => {
    console.log('');
    console.log('  ╔══════════════════════════════════════════════╗');
    console.log('  ║   Finance Backend API  •  v1.0.0             ║');
    console.log(`  ║   Listening →  http://localhost:${PORT}         ║`);
    console.log('  ╚══════════════════════════════════════════════╝');
    console.log('');
  });
}).catch(err => { console.error('Failed to init DB:', err); process.exit(1); });

 
