const ApiError = require('../utils/ApiError');

// Usage: validate({ body: schema, params: schema, query: schema })
const validate = (schemas) => (req, res, next) => {
  for (const key of ['params', 'query', 'body']) {
    if (schemas[key]) {
      const result = schemas[key].safeParse(req[key] ?? {});
      if (!result.success) {
        const details = result.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        }));
        return next(new ApiError(400, 'Validation failed', 'VALIDATION_ERROR', details));
      }
      req[key] = result.data;
    }
  }
  return next();
};

module.exports = validate;
