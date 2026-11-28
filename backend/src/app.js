const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { env } = require('./config/env');
const sanitize = require('./middleware/sanitize');
const { apiLimiter } = require('./middleware/rateLimiter');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const routes = require('./routes');

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.corsOrigin === '*' ? '*' : env.corsOrigin.split(',').map((s) => s.trim()),
  })
);
if (!env.isTest) app.use(morgan('dev'));
app.use(express.json({ limit: '64kb' }));
app.use(sanitize);
app.use('/api', apiLimiter);

app.get('/api/health', (_req, res) => {
  res.json({ success: true, message: 'EcoTrack API is healthy', data: { status: 'ok', time: new Date().toISOString() } });
});

app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
