import mongoose from "mongoose";

const folderSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", default: null },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  nameKey: { type: String, required: true },
  slug: { type: String, required: true },
}, { timestamps: true });

folderSchema.index({ owner: 1, nameKey: 1 }, { unique: true, partialFilterExpression: { workspace: null } });
folderSchema.index({ owner: 1, slug: 1 }, { unique: true, partialFilterExpression: { workspace: null } });
folderSchema.index({ workspace: 1, nameKey: 1 }, { unique: true, partialFilterExpression: { workspace: { $type: "objectId" } } });
folderSchema.index({ workspace: 1, slug: 1 }, { unique: true, partialFilterExpression: { workspace: { $type: "objectId" } } });

export default mongoose.model("Folder", folderSchema);
