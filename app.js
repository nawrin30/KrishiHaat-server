const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const app = express();
app.use(cors({
  origin: (process.env.CLIENT_URL || 'http://localhost:3000').split(',').map((value) => value.trim()),
  credentials: true
}));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.get('/api/health', (_req, res) => res.json({ ok: true, name: 'KrishiHaat API' }));
app.use('/api/crops', require('./modules/crop/crop.routes'));
app.use('/api/auth', require('./modules/user/user.routes'));
app.use('/api/batches', require('./modules/batch/batch.routes'));
app.use('/api/orders', require('./modules/order/order.routes'));
app.use('/api/payments', require('./modules/payment/payment.routes'));
app.use('/api/ai', require('./modules/ai/ai.routes'));
app.use('/api/operator', require('./modules/analytics/operator.routes'));
app.use('/api/admin', require('./modules/analytics/admin.routes'));

app.use((req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` }));
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});
module.exports = app;
