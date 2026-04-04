const idempotencyStore = new Map();

const idempotencyMiddleware = (req, res, next) => {
  const key = req.headers['idempotency-key'];
  if (!key) {
    return next();
  }

  const namespacedKey = `${req.method}:${req.originalUrl}:${key}`;
  if (idempotencyStore.has(namespacedKey)) {
    return res.status(200).json(idempotencyStore.get(namespacedKey));
  }

  const originalJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode === 201) {
      idempotencyStore.set(namespacedKey, body);
    }
    return originalJson(body);
  };

  return next();
};

module.exports = {
  idempotencyMiddleware,
  idempotencyStore
};
