const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const { notFoundHandler, errorHandler } = require('./middleware/error');
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/users.routes');
const domainRoutes = require('./routes/domains.routes');

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || true,
    credentials: true,
  })
);
app.use(express.json());

app.get('/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/domains', domainRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = { app };
