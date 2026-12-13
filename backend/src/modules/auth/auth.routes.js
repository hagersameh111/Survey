import express from "express";

import { register, login, getMe, resetPassword } from "./auth.controller.js";

import validate from "../../validations/validate.js";

import { registerSchema, loginSchema, passwordResetSchema } from "./auth.validation.js";

import { auth } from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.post(
  "/register",
  validate(registerSchema),
  register
);

router.post(
  "/login",
  validate(loginSchema),
  login
);

router.get(
  "/me",
  auth,
  getMe
);

router.post("/reset-password", validate(passwordResetSchema), resetPassword);

export default router;
