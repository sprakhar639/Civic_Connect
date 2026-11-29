import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../src/features/auth/user.model.js";

const { MONGODB_URI, SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD } =
  process.env;
if (
  !MONGODB_URI ||
  !SEED_ADMIN_NAME ||
  !SEED_ADMIN_EMAIL ||
  !SEED_ADMIN_PASSWORD
) {
  throw new Error(
    "Set MONGODB_URI, SEED_ADMIN_NAME, SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env before seeding.",
  );
}
if (SEED_ADMIN_PASSWORD.length < 14)
  throw new Error("SEED_ADMIN_PASSWORD must be at least 14 characters.");

try {
  await mongoose.connect(MONGODB_URI);
  const email = SEED_ADMIN_EMAIL.toLowerCase().trim();
  const exists = await User.findOne({ email });
  if (exists)
    throw new Error(
      "An account with this email already exists. No changes made.",
    );
  const passwordHash = await bcrypt.hash(
    SEED_ADMIN_PASSWORD,
    Number(process.env.BCRYPT_ROUNDS || 12),
  );
  await User.create({
    name: SEED_ADMIN_NAME,
    email,
    passwordHash,
    role: "ADMIN",
    active: true,
  });
  console.log(`Admin account created: ${email}`);
} finally {
  await mongoose.disconnect();
}
