const ApiError = require('../utils/ApiError');
const { env } = require('../config/env');

function notFound(req, _res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

/** Centralised error handler – converts every error into the standard envelope. */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  let error = err;

  if (!(error instanceof ApiError)) {
    if (error.name === 'ValidationError') {
      const details = Object.values(error.errors).map((e) => ({ field: e.path, message: e.message }));
      error = ApiError.badRequest(details[0] ? details[0].message : 'Validation failed', details);
    } else if (error.name === 'CastError') {
      error = ApiError.badRequest(`Invalid value for ${error.path}`);
    } else if (error.code === 11000) {
      error = ApiError.conflict('Duplicate value', 'DUPLICATE');
    } else if (error.type === 'entity.parse.failed') {
      error = ApiError.badRequest('Malformed JSON body');
    } else if (error.type === 'entity.too.large') {
      error = new ApiError(413, 'Request body too large', 'PAYLOAD_TOO_LARGE');
    } else {
      if (!env.isTest) console.error('[error]', err);
      error = new ApiError(500, 'Something went wrong on our side', 'INTERNAL_ERROR');
    }
  }

  const body = { success: false, error: { code: error.code, message: error.message } };
  if (error.details) body.error.details = error.details;
  res.status(error.statusCode).json(body);
}

module.exports = { notFound, errorHandler };
