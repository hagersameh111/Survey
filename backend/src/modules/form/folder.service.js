import mongoose from "mongoose";
import Folder from "./folder.model.js";
import Form from "./form.model.js";
import { hasActiveWorkspaceAccess } from "../workspace/workspace.service.js";

const folderError = (message, statusCode) => Object.assign(new Error(message), { statusCode });
const slugify = (name) => name.toLocaleLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");

export const createFolder = async (userId, { name, workspaceId }) => {
  const cleanName = name.trim();
  if (!cleanName) throw folderError("Folder name is required", 400);
  const workspace = workspaceId || null;
  if (workspace) {
    if (!mongoose.isValidObjectId(workspace) || !(await hasActiveWorkspaceAccess(workspace, userId))) throw folderError("Workspace not found", 404);
  }
  const slug = slugify(cleanName);
  if (!slug) throw folderError("Folder name must include a letter or number", 400);
  if (["drafts", "my-workspace"].includes(slug)) throw folderError("That folder name is reserved", 409);
  const scope = workspace
    ? { workspace, visibility: "shared" }
    : { owner: userId, visibility: "private" };
  const escapedName = cleanName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (await Form.exists({ ...scope, folder: { $in: [slug, new RegExp(`^${escapedName}$`, "i")] } })) {
    throw folderError("A folder with that name already exists in this workspace", 409);
  }
  try {
    return await Folder.create({
      owner: userId,
      workspace,
      name: cleanName,
      nameKey: cleanName.toLocaleLowerCase(),
      slug,
    });
  } catch (error) {
    if (error?.code === 11000) throw folderError("A folder with that name already exists in this workspace", 409);
    throw error;
  }
};
