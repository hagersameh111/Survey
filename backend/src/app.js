import express from "express";
import authRoutes from "./modules/auth/auth.routes.js";
import formRoutes from "./modules/form/form.routes.js";
import responseRoutes, {
  publicSubmissionRoutes,
} from "./modules/response/response.routes.js";
import publicFormRoutes from "./modules/form/public-form.routes.js";
import workspaceRoutes from "./modules/workspace/workspace.routes.js";
import invitationRoutes from "./modules/workspace/invitation.routes.js";
import shortUrlRoutes, { publicShortUrlRoutes } from "./modules/short-url/short-url.routes.js";

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization,X-Participant-Token");
  }

  if (req.method === "OPTIONS") return res.sendStatus(origin && allowedOrigins.includes(origin) ? 204 : 403);
  next();
});

app.use(express.json({ limit: "8mb" }));

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/public/forms", publicFormRoutes);
app.use("/api/v1/public/forms", publicSubmissionRoutes);
app.use("/api/v1/forms", formRoutes);
app.use("/api/v1/forms", responseRoutes);
app.use("/api/v1/workspaces", workspaceRoutes);
app.use("/api/v1/invitations", invitationRoutes);
app.use("/api/v1/short-urls", shortUrlRoutes);
app.use("/s", publicShortUrlRoutes);
// New shortlinks live at /:code. Keep /s/:code working for links already shared.
app.use("/", publicShortUrlRoutes);

export default app;
