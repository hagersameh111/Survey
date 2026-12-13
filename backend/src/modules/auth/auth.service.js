import User from "../user/user.model.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { createHash } from "node:crypto";

const createAuthToken = (user) => jwt.sign(
  {
    id: user._id,
    role: user.role,
  },
  process.env.JWT_SECRET,
  {
    expiresIn: process.env.JWT_EXPIRES_IN,
  }
);

export const registerUser = async (userData) => {
    const existingUser = await User.findOne({
    email: userData.email,
});

    if (existingUser) {
    throw new Error("User already exists");
    }
    const hashedPassword = await bcrypt.hash(userData.password, 10);

    const user = await User.create({
        ...userData,
        password: hashedPassword,
    });
    user.password = undefined; // Exclude password from the response

    return { user, token: createAuthToken(user) };
};

export const loginUser = async (userData) => {
    const user = await User.findOne({
        email: userData.email,
    }).select("+password");

    if (!user) {
        throw new Error("Invalid email or password");
    }
    
    const isPasswordValid = await bcrypt.compare(
        userData.password,
        user.password
    );

    if (!isPasswordValid) {
        throw new Error("Invalid email or password");
    }
    user.password = undefined; // Exclude password from the response
    
    const token = createAuthToken(user);

user.password = undefined;

return {
  user,
  token,
};
};

export const resetPasswordWithToken = async ({ token, password }) => {
  const tokenHash = createHash("sha256").update(token, "utf8").digest("hex");
  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.findOneAndUpdate(
    { passwordResetTokenHash: tokenHash, passwordResetExpiresAt: { $gt: new Date() } },
    { $set: { password: hashedPassword, passwordResetTokenHash: null, passwordResetExpiresAt: null } },
    { returnDocument: "after" }
  );
  if (!user) {
    const error = new Error("Password reset link is invalid or expired");
    error.statusCode = 400;
    throw error;
  }
  return true;
};
