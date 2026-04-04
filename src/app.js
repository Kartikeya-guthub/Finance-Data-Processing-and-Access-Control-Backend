const express = require('express');
const rateLimit = require('express-rate-limit');
require('dotenv').config();
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const recordRoutes = require('./routes/record.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const auditRoutes = require('./routes/audit.routes');
const { openApiSpec, serveSwagger } = require('./config/swagger');
const { sendSuccess } = require('./utils/response');
const { NotFoundError } = require('./utils/errors');
const { errorHandler } = require('./middlewares/error.middleware');

const app = express();

const apiLimiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	max: 100,
	standardHeaders: true,
	legacyHeaders: false
});

app.use(express.json());
app.use('/api', apiLimiter);

app.get('/health', (req, res) => {
	return sendSuccess(res, { ok: true }, 'Service is healthy', 200);
});

app.use('/api-docs', ...serveSwagger);
app.get('/openapi.json', (req, res) => {
	res.json(openApiSpec);
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/records', recordRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/audit-logs', auditRoutes);

app.use((req, res, next) => {
	next(new NotFoundError('Route not found'));
});

app.use(errorHandler);

if (require.main === module) {
	const port = process.env.PORT || 3000;

	app.listen(port, () => {
		console.log(`Server listening on port ${port}`);
	});
}

module.exports = app;