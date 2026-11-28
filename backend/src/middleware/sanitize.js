/**
 * NoSQL-injection protection: removes any object keys that start with "$" or
 * contain "." from req.body, req.params and req.query (mutated in place, which
 * is compatible with Express 5 where req.query cannot be reassigned).
 * Example blocked payload: { "email": { "$gt": "" } }
 */
function clean(obj) {
  if (!obj || typeof obj !== 'object') return;
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$') || key.includes('.')) {
      delete obj[key];
    } else {
      clean(obj[key]);
    }
  }
}

module.exports = function sanitize(req, _res, next) {
  clean(req.body);
  clean(req.params);
  clean(req.query);
  next();
};
