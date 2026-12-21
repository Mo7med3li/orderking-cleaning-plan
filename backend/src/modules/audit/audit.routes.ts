import type { FastifyInstance } from "fastify";
import { requireAdmin } from "../../middlewares/auth.middleware";
import auditService from "./services/audit.service";

export async function auditRoutes(app: FastifyInstance) {
  app.get("/verify", { preHandler: requireAdmin }, async () => auditService.verify());
}
