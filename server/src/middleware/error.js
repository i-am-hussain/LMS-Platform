import { env } from '../config/env.js';

export function notFound(req, _res, next) {
  next({ statusCode: 404, message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Something went wrong on the server.';

  if (err.name === 'ValidationError') {
    statusCode = 400;
    const messages = Object.values(err.errors || {}).map((item) => item.message);
    message = messages.join(' ') || 'Please check the data you sent.';
  } else if (err.name === 'CastError') {
    statusCode = 404;
    message = 'Resource not found.';
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0];
    if (field === 'email') message = 'An account with this email already exists.';
    else if (field === 'course' || field === 'student') message = 'You are already enrolled in this course.';
    else message = 'This record already exists.';
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'The request body is not valid JSON.';
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'The request body is too large.';
  }

  if (statusCode >= 500) {
    console.error('[server error]', err);
    if (env.nodeEnv === 'production') message = 'Something went wrong on the server.';
  }

  res.status(statusCode).json({ message });
}
