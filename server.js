require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const mongoose = require('mongoose');

const connectDB = require('./config/db');
const User = require('./models/User');
const { loadUser } = require('./middleware/auth');
const { securityHeaders, sameOrigin } = require('./middleware/security');
const { notFoundApi, errorHandler } = require('./middleware/errorHandler');
const { seedDatabase, ensureAdmin } = require('./seed/seedData');

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';

if (!process.env.SESSION_SECRET) {
  console.warn('Warning: SESSION_SECRET is not set in .env. Using an unsafe default (fine only for learning).');
}

app.disable('x-powered-by');
app.use(securityHeaders);
app.use(express.json({ limit: '100kb' }));
app.use(sameOrigin);

// Static files: css, js, images and uploaded item photos
app.use(express.static(path.join(__dirname, 'public'), { maxAge: isProd ? '1d' : 0 }));

async function start() {
  await connectDB();

  // Sessions are stored in MongoDB so users stay logged in even if the server restarts.
  app.use(
    session({
      name: 'clf.sid',
      secret: process.env.SESSION_SECRET || 'dev-only-secret-change-me',
      resave: false,
      saveUninitialized: false,
      store: MongoStore.create({ client: mongoose.connection.getClient(), ttl: 60 * 60 * 24 }),
      cookie: { httpOnly: true, sameSite: 'lax', secure: isProd, maxAge: 1000 * 60 * 60 * 24 }
    })
  );
  app.use(loadUser);

  // ---------- API ----------
  app.use('/api/auth', require('./routes/authRoutes'));
  app.use('/api/items', require('./routes/itemRoutes'));
  app.use('/api/matches', require('./routes/matchRoutes'));
  app.use('/api/notifications', require('./routes/notificationRoutes'));
  app.use('/api/admin', require('./routes/adminRoutes'));
  app.get('/api/stats', require('./controllers/statsController').publicStats);
  app.use('/api', notFoundApi);

  // ---------- Pages ----------
  const view = (name) => (req, res) => res.sendFile(path.join(__dirname, 'views', name + '.html'));
  const needLogin = (req, res, next) =>
    req.user ? next() : res.redirect('/login?next=' + encodeURIComponent(req.originalUrl));
  const needAdmin = (req, res, next) => (req.user && req.user.role === 'admin' ? next() : res.redirect('/admin-login'));

  app.get('/', view('index'));
  app.get('/lost-items', view('lost-items'));
  app.get('/found-items', view('found-items'));
  app.get('/search', view('search'));
  app.get('/item', view('item'));
  app.get('/login', view('login'));
  app.get('/register', view('register'));
  app.get('/admin-login', view('admin-login'));
  app.get('/report-lost', needLogin, view('report-lost'));
  app.get('/report-found', needLogin, view('report-found'));
  app.get('/dashboard', needLogin, view('dashboard'));
  app.get('/admin', needAdmin, view('admin'));

  app.use((req, res) => res.status(404).sendFile(path.join(__dirname, 'views', '404.html')));
  app.use(errorHandler);

  // Make sure an administrator exists; add demo data on the very first run.
  await ensureAdmin();
  if (process.env.AUTO_SEED === 'true' && (await User.countDocuments({ role: 'user' })) === 0) {
    console.log('Empty database found - adding demo data...');
    await seedDatabase();
  }

  app.listen(PORT, () => {
    console.log('\nCampus Lost and Found Portal is running.');
    console.log('Open this address in your browser:  http://localhost:' + PORT + '\n');
  });
}

start().catch((err) => {
  console.error('Failed to start the server:', err);
  process.exit(1);
});
