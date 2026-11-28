const { validationResult, matchedData } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Runs express-validator chains and rejects with 400 on failure.
 * On success, replaces req.body / req.query with ONLY the validated fields
 * (unknown fields such as "co2Emission" or "points" are silently dropped).
 */
const validate = (chains) => [
  ...chains,
  (req, _res, next) => {
    const result = validationResult(req);
    if (!result.isEmpty()) {
      const details = result.array().map((e) => ({ field: e.path, message: e.msg }));
      return next(ApiError.badRequest(details[0].message, details));
    }
    req.validatedBody = matchedData(req, { locations: ['body'] });
    req.validatedQuery = matchedData(req, { locations: ['query'] });
    return next();
  },
];

module.exports = { validate };
