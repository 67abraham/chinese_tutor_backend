'use strict';

/**
 * Global error handler middleware.
 * Must be registered last with app.use(errorHandler).
 */
function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  const message = err.message || 'Internal server error';

  console.error(`[ERROR] ${req.method} ${req.path} →`, message);

  res.status(status).json({
    error: message,
    path: req.path,
    timestamp: new Date().toISOString(),
  });
}

/**
 * 404 handler — call before errorHandler for unknown routes.
 */
function notFound(req, res, next) {
  const err = new Error(`Route not found: ${req.method} ${req.path}`);
  err.status = 404;
  next(err);
}

module.exports = { errorHandler, notFound };
