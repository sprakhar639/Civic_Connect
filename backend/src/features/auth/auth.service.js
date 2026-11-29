import bcrypt from "bcryptjs";
import User from "./user.model.js";
import { signAccessToken } from "../../utils/jwt.js";
import { HttpError } from "../../utils/httpError.js";

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    "+passwordHash",
  );
  const valid =
    user && user.active && (await bcrypt.compare(password, user.passwordHash));
  if (!valid) throw new HttpError(401, "Invalid email or password.");

  user.lastLoginAt = new Date();
  await user.save();

  const safeUser = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
  return { token: signAccessToken(user), user: safeUser };
}
