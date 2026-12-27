module.exports = (req, res, next) => {
  const startedAt = Date.now();
  res.on('finish', () => {
    console.log(
      `${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - startedAt}ms`
    );
  });
  next();
};

// requestLogger.js: marks startedAt -> registers res.on('finish') for method, originalUrl, statusCode, and ms -> calls next().