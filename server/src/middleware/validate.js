const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

const validate = (req, _res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const details = errors.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg,
    }));
    const firstMessage = details[0]?.message || 'Invalid request data';
    return next(new ApiError(400, firstMessage, details));
  }
  next();
};

module.exports = validate;
