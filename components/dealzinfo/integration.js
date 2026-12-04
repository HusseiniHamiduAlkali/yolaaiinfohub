import express, { Router } from "express";

import adminExtras from "./server/routes/admin-extras.js";
import adminRoutes from "./server/routes/admin.js";
import extrasRoutes, { UPLOAD_DIR } from "./server/routes/extras.js";
import publicRoutes from "./server/routes/public.js";

export default function createDealzRouter(requireAdmin) {
  const router = Router();
  router.use("/admin", requireAdmin, adminExtras);
  router.use("/admin", requireAdmin, adminRoutes);
  // Photos attached to price reports (served read-only, never executed).
  router.use("/uploads", express.static(UPLOAD_DIR, { fallthrough: false, index: false, dotfiles: "deny", setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff") }));
  router.use("/", extrasRoutes);
  router.use("/", publicRoutes);
  return router;
}
