function requestLogger(req, res, next) {
  const startTime = process.hrtime.bigint();

  res.on("finish", () => {
    const endTime = process.hrtime.bigint();
    const durationMs = Math.round(Number(endTime - startTime) / 1e6);
    console.log(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${durationMs} ms]`);
  });

  next();
}

module.exports = requestLogger;
