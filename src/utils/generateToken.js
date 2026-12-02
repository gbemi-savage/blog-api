import jwt from "jsonwebtoken";

export function generateToken(user) {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is missing.");
  }

  return jwt.sign(
    { id: user.id, role: user.role },
    secret,
    { expiresIn: "1h" }
  );
}