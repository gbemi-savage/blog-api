export function notFound(req, res, next) {
  res.status(404).json({
    status: "error",
    message: "The requested resource could not be found.",
  });
}

export function errorHandler(err, req, res, next) {
  console.error(err);

  if (res.headersSent) {
    return next(err);
  }

  const status = err.status || err.statusCode || 500;
  const safeStatus = Number.isInteger(status) && status >= 400 && status <= 599
    ? status
    : 500;

  const message = safeStatus >= 500
    ? "Something went wrong on our server. Please try again shortly."
    : err.message || "The request could not be completed.";

  res.status(safeStatus).json({
    status: "error",
    message,
  });
}
