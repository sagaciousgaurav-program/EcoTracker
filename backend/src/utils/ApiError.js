/** Operational error with an HTTP status and a machine-readable code. */
class ApiError extends Error {
  constructor(statusCode, message, code = 'ERROR', details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }

  static badRequest(msg, details) { return new ApiError(400, msg, 'BAD_REQUEST', details); }
  static unauthorized(msg = 'Authentication required') { return new ApiError(401, msg, 'UNAUTHORIZED'); }
  static forbidden(msg = 'You do not have access to this resource') { return new ApiError(403, msg, 'FORBIDDEN'); }
  static notFound(msg = 'Resource not found') { return new ApiError(404, msg, 'NOT_FOUND'); }
  static conflict(msg, code = 'CONFLICT') { return new ApiError(409, msg, code); }
}

module.exports = ApiError;
