import {
  createForm,
  closeForm,
  pauseForm,
  resumeForm,
  duplicateForm,
  getFormById,
  getPublicFormById,
  reopenForm,
  updateForm,
  moveForm as moveFormService,
  addPage,
  saveBuilder as saveBuilderService,
  listForms,
  publishForm as publishFormService,
  updateFormAccess as updateFormAccessService,
  updateFormIdentityMode as updateFormIdentityModeService,
  deleteForm as deleteFormService,
} from "./form.service.js";
import Form from "./form.model.js";
import Response from "../response/response.model.js";
import { hasActiveWorkspaceAccess } from "../workspace/workspace.service.js";
import Folder from "./folder.model.js";
import { createFolder as createFolderService } from "./folder.service.js";

export const getFolders = async (req, res) => {
  try {
    const filter = req.query.workspaceId
      ? { workspace: req.query.workspaceId, visibility: "shared" }
      : { owner: req.user.id, $or: [{ visibility: "private" }, { visibility: { $exists: false } }] };
    if (req.query.workspaceId && !(await hasActiveWorkspaceAccess(req.query.workspaceId, req.user.id))) {
      return res.status(404).json({ success: false, message: "Workspace not found" });
    }
    const scope = req.query.workspaceId ? { workspace: req.query.workspaceId } : { owner: req.user.id, workspace: null };
    const [forms, storedFolders] = await Promise.all([
      Form.find(filter).select("folder status").lean(),
      Folder.find(scope).select("name slug").sort({ name: 1 }).lean(),
    ]);
    const counts = new Map();
    forms.filter((form) => form.status !== "draft").forEach(({ folder }) => counts.set(folder || "my-workspace", (counts.get(folder || "my-workspace") || 0) + 1));
    const folderBySlug = new Map(storedFolders.map((folder) => [folder.slug, { id: folder.slug, folderId: String(folder._id), slug: folder.slug, name: folder.name, section: req.query.workspaceId ? "shared" : "private" }]));
    counts.forEach((_count, slug) => {
      if (!folderBySlug.has(slug)) folderBySlug.set(slug, { id: slug, slug, name: slug.split("-").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" "), section: req.query.workspaceId ? "shared" : "private" });
    });
    folderBySlug.set("my-workspace", { id: "my-workspace", slug: "my-workspace", name: "My workspace", section: req.query.workspaceId ? "shared" : "private" });
    folderBySlug.set("drafts", { id: "drafts", slug: "drafts", name: "Drafts", section: "private", formsCount: forms.filter((form) => form.status === "draft").length });
    const data = [...folderBySlug.values()].map((folder) => ({ ...folder, formsCount: folder.formsCount ?? counts.get(folder.slug) ?? 0 }));
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("Get folders error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const createFolder = async (req, res) => {
  try {
    const folder = await createFolderService(req.user.id, req.body);
    return res.status(201).json({ success: true, data: folder });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, message: error.statusCode ? error.message : "Could not create folder" });
  }
};

export const move = async (req, res) => {
  try {
    const form = await moveFormService(req.params.formId, req.user.id, req.body);
    return res.status(200).json({ success: true, data: form });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, message: error.statusCode ? error.message : "Could not move form" });
  }
};

export const getResponseStats = async (req, res) => {
  try {
    const filter = req.query.workspaceId
      ? { workspace: req.query.workspaceId, visibility: "shared" }
      : { owner: req.user.id, $or: [{ visibility: "private" }, { visibility: { $exists: false } }] };
    if (req.query.workspaceId && !(await hasActiveWorkspaceAccess(req.query.workspaceId, req.user.id))) {
      return res.status(404).json({ success: false, message: "Workspace not found" });
    }
    const forms = await Form.find(filter).select("_id").lean();
    const collected = await Response.countDocuments({ form: { $in: forms.map((form) => form._id) } });
    return res.status(200).json({ success: true, data: { collected, limit: 100 } });
  } catch (error) {
    console.error("Get response stats error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const create = async (req, res) => {
  try {
    const form = await createForm(req.user.id, req.body);

    return res.status(201).json({
      success: true,
      data: form,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
        ...(error.reasonCode ? { code: error.reasonCode } : {}),
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const duplicate = async (req, res) => {
  try {
    const form = await duplicateForm(req.params.formId, req.user.id);

    return res.status(201).json({
      success: true,
      data: form,
    });
  } catch (error) {
    if (error.message === "Form not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Duplicate form error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getAll = async (req, res) => {
  try {
    const forms = await listForms(req.user.id, req.query);

    return res.status(200).json({
      success: true,
      count: forms.length,
      data: forms,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Get all forms error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getById = async (req, res) => {
  try {
    const form = await getFormById(
      req.params.formId,
      req.user.id
    );

    return res.status(200).json({
      success: true,
      data: form,
    });
  } catch (error) {
    return res.status(404).json({
      success: false,
      message: error.message,
    });
  }
};

export const remove = async (req, res) => {
  try {
    await deleteFormService(req.params.formId, req.user.id);

    return res.status(200).json({
      success: true,
      message: "Form deleted successfully",
    });
  } catch (error) {
    if ([400, 404, 409].includes(error.statusCode)) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Delete form error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getPublicById = async (req, res) => {
  try {
    const form = await getPublicFormById(req.params.formId);

    if (!form) {
      return res.status(404).json({
        success: false,
        message: "Form not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: form,
    });
  } catch (error) {
    if ([400, 403].includes(error.statusCode)) return res.status(error.statusCode).json({ success: false, message: error.message });
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const update = async (req, res) => {
  try {
    const form = await updateForm(
      req.params.formId,
      req.user.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      data: form,
    });
  } catch (error) {
    const statusCode = error.statusCode ||
      (error.message === "Form content can only be changed for draft forms"
        ? 400
        : 404);

    return res.status(statusCode).json({
      success: false,
      message: error.message,
    });
  }
};

export const addPageToForm = async (req, res) => {
  try {
    const form = await addPage(
      req.params.formId,
      req.user.id,
      req.body
    );

    return res.status(201).json({
      success: true,
      data: form,
    });
  } catch (error) {
    return res.status(error.statusCode || 400).json({
      success: false,
      message: error.message,
    });
  }
};

export const saveBuilder = async (req, res) => {
  try {
    const form = await saveBuilderService(
      req.params.formId,
      req.user.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      data: form,
    });
  } catch (error) {
    return res.status(error.statusCode || 400).json({
      success: false,
      message: error.message,
    });
  }
};


export const publish = async (req, res) => {
  try {
    const form = await publishFormService(
      req.params.formId,
      req.user.id
    );

    return res.status(200).json({
      message: "Form published successfully",
      data: form,
    });
  } catch (error) {
    if (error.statusCode === 409) {
      return res.status(409).json({
        message: error.message,
      });
    }

    if (error.statusCode === 403) {
      return res.status(403).json({
        message: error.message,
        ...(error.reasonCode ? { code: error.reasonCode } : {}),
      });
    }

    if (error.details) {
      return res.status(400).json({
        message: error.message,
        errors: error.details,
      });
    }

    if (error.message === "Form not found") {
      return res.status(404).json({
        message: error.message,
      });
    }

    if (
      error.message === "Form is already published" ||
      error.message === "Closed forms cannot be published"
    ) {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.error("Publish form error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const close = async (req, res) => {
  try {
    const form = await closeForm(req.params.formId, req.user.id);

    return res.status(200).json({
      success: true,
      data: form,
    });
  } catch (error) {
    if (error.message === "Form not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    if (error.message === "Only published forms can be closed") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    if (error.statusCode === 409) {
      return res.status(409).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Close form error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const updatePublicStatus = async (req, res, operation, service, expectedError) => {
  try {
    const form = await service(req.params.formId, req.user.id);
    return res.status(200).json({ success: true, data: form });
  } catch (error) {
    if (error.message === "Form not found") return res.status(404).json({ success: false, message: error.message });
    if (error.message === expectedError) return res.status(400).json({ success: false, message: error.message });
    if (error.statusCode === 409) return res.status(409).json({ success: false, message: error.message });
    console.error(`${operation} form error:`, error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const pause = (req, res) => updatePublicStatus(req, res, "Pause", pauseForm, "Only published forms can be paused");
export const resume = (req, res) => updatePublicStatus(req, res, "Resume", resumeForm, "Only paused forms can be resumed");

export const reopen = async (req, res) => {
  try {
    const form = await reopenForm(req.params.formId, req.user.id);

    return res.status(200).json({
      success: true,
      data: form,
    });
  } catch (error) {
    if (error.message === "Form not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    if (error.message === "Only closed forms can be reopened") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    if (error.statusCode === 403) {
      return res.status(403).json({
        success: false,
        message: error.message,
        ...(error.reasonCode ? { code: error.reasonCode } : {}),
      });
    }

    if (error.statusCode === 409) {
      return res.status(409).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Reopen form error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


export const updateAccess = async (req, res) => {
  try {
    const result = await updateFormAccessService(
      req.params.formId,
      req.user.id,
      req.body
    );

    return res.status(200).json({
      message: "Form access settings updated successfully",
      data: result,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        message: error.message,
      });
    }

    console.error("Update form access error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const updateIdentityMode = async (req, res) => {
  try {
    const result = await updateFormIdentityModeService(
      req.params.formId,
      req.user.id,
      req.body.identityMode
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Update form identity mode error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
