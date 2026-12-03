import express from "express";
import { auth } from "../../middlewares/auth.middleware.js";
import validate from "../../validations/validate.js";
import {
  formIdSchema,
  responseIdSchema,
  responseListQuerySchema,
  submitResponseSchema,
  finishRatingSchema,
} from "./response.validation.js";
import { exportAll, getById, list, saveFinishRating, submit } from "./response.controller.js";

const router = express.Router();

const optionalAuth = (req, res, next) => {
  if (!req.headers.authorization) {
    return next();
  }

  return auth(req, res, next);
};

const validateFormId = (req, res, next) => {
  const result = formIdSchema.safeParse(req.params.formId);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: result.error.issues[0]?.message || "Invalid form ID",
    });
  }

  return next();
};

const validateResponseId = (req, res, next) => {
  const result = responseIdSchema.safeParse(req.params.responseId);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: result.error.issues[0]?.message || "Invalid response ID",
    });
  }

  return next();
};

const validateResponseListQuery = (req, res, next) => {
  const result = responseListQuerySchema.safeParse(req.query);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: result.error.issues[0]?.message || "Invalid response query",
    });
  }

  req.responseListQuery = result.data;
  return next();
};

const validateWorkspaceQuery = (req, res, next) => {
  if (req.query.workspaceId && req.query.workspaceId !== "personal" && !/^[a-f\d]{24}$/i.test(req.query.workspaceId)) {
    return res.status(400).json({ success: false, message: "Invalid workspace ID" });
  }
  return next();
};

const readParticipantToken = (req, _res, next) => {
  req.participantToken = req.get("X-Participant-Token");
  return next();
};

const submissionMiddleware = [
  optionalAuth,
  validateFormId,
  readParticipantToken,
  validate(submitResponseSchema),
  submit,
];

router.get(
  "/:formId/responses/export",
  auth,
  validateFormId,
  validateWorkspaceQuery,
  exportAll
);

router.post(
  "/:formId/responses/:responseId/finish-rating",
  optionalAuth,
  validateFormId,
  validateResponseId,
  validate(finishRatingSchema),
  saveFinishRating
);

router.get(
  "/:formId/responses",
  auth,
  validateFormId,
  validateWorkspaceQuery,
  validateResponseListQuery,
  list
);

router.get(
  "/:formId/responses/:responseId",
  auth,
  validateFormId,
  validateWorkspaceQuery,
  validateResponseId,
  getById
);

router.post(
  "/:formId/responses",
  ...submissionMiddleware
);

export const publicSubmissionRoutes = express.Router();
publicSubmissionRoutes.post(
  "/:formId/responses",
  ...submissionMiddleware
);
publicSubmissionRoutes.post(
  "/:formId/responses/:responseId/finish-rating",
  optionalAuth,
  validateFormId,
  validateResponseId,
  validate(finishRatingSchema),
  saveFinishRating
);

export default router;
