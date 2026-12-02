import jwt from "jsonwebtoken";

export function optionalAuthenticateToken(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization) {
    return next();
  }

  if (!authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      status: "error",
      message: "Invalid authentication header."
    });
  }

  try {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is missing.");
    }

    const decoded = jwt.verify(authorization.slice(7), secret);

    req.user = {
      id: decoded.id,
      role: decoded.role
    };

    next();
  } catch {
    return res.status(401).json({
      status: "error",
      message: "Invalid or expired authentication token."
    });
  }
}