import api from "./axios";

/* ---------- existing functions (unchanged) ---------- */

export const createForm = async (form) => {
  const { data } = await api.post("/forms", form);
  return data.data;
};

export const getForm = async (formId) => {
  const { data } = await api.get(`/forms/${formId}`);
  return data.data;
};

export const getPublicForm = async (formId) => {
  const { data } = await api.get(`/public/forms/${formId}`);
  return data.data;
};

export const submitFormResponse = async (formId, response, participantToken) => {
  const { data } = await api.post(`/public/forms/${formId}/responses`, response, {
    headers: participantToken ? { "X-Participant-Token": participantToken } : {},
  });
  return data.data;
};

export const saveFormFinishRating = async (formId, responseId, rating, participantToken) => {
  const { data } = await api.post(`/public/forms/${formId}/responses/${responseId}/finish-rating`, { rating }, {
    headers: participantToken ? { "X-Participant-Token": participantToken } : {},
  });
  return data.data;
};

export const issueParticipantToken = async (formId) => {
  const { data } = await api.post(`/public/forms/${formId}/participant-tokens`);
  return data.data.participantToken;
};

export const updateForm = async (formId, changes) => {
  const { data } = await api.patch(`/forms/${formId}`, changes);
  return data.data;
};

export const moveForm = async (formId, location) => {
  const { data } = await api.patch(`/forms/${formId}/location`, location);
  return data.data;
};

export const saveFormBuilder = async (formId, builder) => {
  const { data } = await api.put(`/forms/${formId}/builder`, builder);
  return data.data;
};

/* ---------- NEW: dashboard / sidebar ---------- */
// Matches your { data: { data: ... } } response envelope.
// Endpoint paths below are assumptions: change them to match your backend.

// Normalise field names so the UI only deals with one shape
const normalizeForm = (f) => {
  const id = f.id ?? f._id;
  const status = f.status ?? "draft";
  return {
    id,
    title: f.title ?? f.name ?? "Untitled form",
    status,
    folder: f.folder ?? f.folderId?.slug ?? null,
    folderId: f.folderId?._id || f.folderId || null,
    folderName: f.folderName ?? f.folderId?.name ?? null,
    workspace: f.workspace ? String(f.workspace._id || f.workspace) : null,
    visibility: f.visibility ?? "private",
    responsesCount: f.responsesCount ?? f.responses_count ?? f.responses ?? 0,
    createdAt: f.createdAt ?? f.created_at,
    updatedAt: f.updatedAt ?? f.updated_at,
    shortUrl: f.shortUrl ?? f.short_url ?? f.link ?? (status === "published" ? `${window.location.origin}/view?formId=${id}` : ""),
  };
};

export const getFolders = async (signal, workspaceId) => {
  const { data } = await api.get("/forms/folders", { signal, params: { workspaceId } });
  return (data.data ?? []).map((f) => ({
    id: f.id ?? f._id,
    folderId: f.folderId ?? null,
    slug: f.slug,
    name: f.name,
    section: f.section ?? "private", // "private" | "shared"
    count: f.formsCount ?? f.forms_count ?? f.count ?? 0,
  }));
};

export const createFolder = async (name, workspaceId) => {
  const { data } = await api.post("/forms/folders", { name, workspaceId: workspaceId || null });
  return data.data;
};

export const getForms = async ({ folder, sort, order, workspaceId }, signal) => {
  const { data } = await api.get("/forms", { params: { folder, sort, order, workspaceId }, signal });
  return (data.data ?? []).map(normalizeForm);
};

export const getResponseStats = async (signal, workspaceId) => {
  const { data } = await api.get("/forms/stats/responses", { signal, params: { workspaceId } });
  return data.data;
};

export const deleteForm = async (formId) => {
  await api.delete(`/forms/${formId}`);
};

export const duplicateForm = async (formId) => {
  const { data } = await api.post(`/forms/${formId}/duplicate`);
  return data.data;
};

export const publishForm = async (formId) => {
  const { data } = await api.post(`/forms/${formId}/publish`);
  return data.data;
};

export const closeForm = async (formId) => {
  const { data } = await api.post(`/forms/${formId}/close`);
  return data.data;
};

export const pauseForm = async (formId) => {
  const { data } = await api.post(`/forms/${formId}/pause`);
  return data.data;
};

export const resumeForm = async (formId) => {
  const { data } = await api.post(`/forms/${formId}/resume`);
  return data.data;
};

export const reopenForm = async (formId) => {
  const { data } = await api.post(`/forms/${formId}/reopen`);
  return data.data;
};

export const updateFormAccess = async (formId, access) => {
  const { data } = await api.patch(`/forms/${formId}/access`, access);
  return data.data;
};

export const updateFormIdentityMode = async (formId, identityMode) => {
  const { data } = await api.patch(`/forms/${formId}/settings/identity-mode`, { identityMode });
  return data.data;
};

export const getResponses = async (formId, params = {}) => {
  const { data } = await api.get(`/forms/${formId}/responses`, { params });
  return data;
};

export const getResponseExport = async (formId, workspaceId) => {
  const { data } = await api.get(`/forms/${formId}/responses/export`, { params: { workspaceId } });
  return data.data;
};

export const getShortUrls = async (workspaceId) => {
  const { data } = await api.get("/short-urls", { params: { workspaceId } });
  return data.data;
};

export const createShortUrl = async (payload, workspaceId) => {
  const { data } = await api.post("/short-urls", payload, { params: { workspaceId } });
  return data.data;
};

export const updateShortUrl = async (id, changes) => {
  const { data } = await api.patch(`/short-urls/${id}`, changes);
  return data.data;
};

export const deleteShortUrl = async (id) => {
  await api.delete(`/short-urls/${id}`);
};

export const getResponse = async (formId, responseId, workspaceId) => {
  const { data } = await api.get(`/forms/${formId}/responses/${responseId}`, { params: { workspaceId } });
  return data.data;
};
