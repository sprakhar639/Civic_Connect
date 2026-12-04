import jwt from "jsonwebtoken";

export function signAccessToken(user) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 64) {
    throw new Error("JWT_SECRET must contain at least 64 characters.");
  }

  return jwt.sign(
    { role: user.role, name: user.name, tokenVersion: user.tokenVersion || 0 },
    process.env.JWT_SECRET,
    {
      subject: user._id.toString(),
      expiresIn: process.env.JWT_EXPIRES_IN || "8h",
      issuer: "civicconnect-api",
      audience: "civicconnect-web",
    },
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET, {
    issuer: "civicconnect-api",
    audience: "civicconnect-web",
    algorithms: ["HS256"],
  });
}
