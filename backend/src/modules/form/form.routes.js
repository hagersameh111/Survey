import express from "express";
import { z } from "zod";
import {
  create,
  close,
  pause,
  resume,
  duplicate,
  getById,
  getAll,
  update,
  addPageToForm,
  saveBuilder,
  publish,
  reopen,
  updateAccess,
  updateIdentityMode,
  remove,
  getFolders,
  getResponseStats,
  move,
  createFolder,
} from "./form.controller.js";

import { auth } from "../../middlewares/auth.middleware.js";
import validate from "../../validations/validate.js";

import {
  createFormSchema,
  updateFormSchema,
  addPageSchema,
  saveBuilderSchema,
  formAccessSchema,
  updateIdentityModeSchema,
  formIdSchema,
} from "./form.validation.js";

const router = express.Router();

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

const validateWorkspaceQuery = (req, res, next) => {
  if (req.query.workspaceId && !/^[a-f\d]{24}$/i.test(req.query.workspaceId)) {
    return res.status(400).json({ success: false, message: "Invalid workspace ID" });
  }
  return next();
};

router.get("/", auth, validateWorkspaceQuery, getAll);
router.get("/folders", auth, validateWorkspaceQuery, getFolders);
router.post("/folders", auth, validate(z.object({ name: z.string().trim().min(1).max(100), workspaceId: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional() }).strict()), createFolder);
router.get("/stats/responses", auth, validateWorkspaceQuery, getResponseStats);

router.post(
  "/",
  auth,
  validate(createFormSchema),
  create
);

router.post("/:formId/duplicate", auth, validateFormId, duplicate);

router.get(
  "/:formId",
  auth,
  validateFormId,
  getById
);

router.delete("/:formId", auth, validateFormId, remove);

router.patch(
  "/:formId",
  auth,
  validateFormId,
  validate(updateFormSchema),
  update
);

router.patch("/:formId/location", auth, validateFormId, validate(z.object({ workspaceId: z.string().nullable().optional(), folder: z.string().min(1).max(100).optional() }).strict()), move);

router.post(
  "/:formId/pages",
  auth,
  validateFormId,
  validate(addPageSchema),
  addPageToForm

);

router.put(
  "/:formId/builder",
  auth,
  validateFormId,
  validate(saveBuilderSchema),
  saveBuilder
);

router.post("/:formId/publish", auth, validateFormId, publish);
router.post("/:formId/close", auth, validateFormId, close);
router.post("/:formId/pause", auth, validateFormId, pause);
router.post("/:formId/resume", auth, validateFormId, resume);
router.post("/:formId/reopen", auth, validateFormId, reopen);

router.patch(
  "/:formId/access",
  auth,
  validateFormId,
  validate(formAccessSchema),
  updateAccess
);

router.patch(
  "/:formId/settings/identity-mode",
  auth,
  validateFormId,
  validate(updateIdentityModeSchema),
  updateIdentityMode
);
export default router;
