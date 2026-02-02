function notFoundHandler(req, res) {
  return res.status(404).json({ message: 'Not found' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // eslint-disable-next-line no-console
  console.error(err);

  if (err && err.name === 'ZodError') {
    const issues = Array.isArray(err.issues)
      ? err.issues.map((i) => ({ path: i.path?.join('.'), message: i.message }))
      : [];

    const message = issues.length
      ? issues.map((i) => (i.path ? `${i.path}: ${i.message}` : i.message)).join(', ')
      : 'Validation error';

    return res.status(400).json({ message, issues });
  }

  const status = err.statusCode || 500;
  const message = err.message || 'Server error';
  return res.status(status).json({ message });
}

module.exports = { notFoundHandler, errorHandler };
