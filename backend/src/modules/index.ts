import type { FastifyInstance } from "fastify";
import { authRoutes } from "./auth/auth.routes";
import { roomsRoutes, staffRoutes } from "./rooms/rooms.routes";
import { schedulesRoutes } from "./rooms/schedules.routes";
import { scansRoutes } from "./scans/scans.routes";
import { reportsRoutes } from "./reports/reports.routes";
import { auditRoutes } from "./audit/audit.routes";

export async function registerModules(app: FastifyInstance) {
  await app.register(authRoutes, { prefix: "/auth" });
  await app.register(roomsRoutes, { prefix: "/rooms" });
  await app.register(staffRoutes);
  await app.register(schedulesRoutes, { prefix: "/schedules" });
  await app.register(scansRoutes, { prefix: "/scans" });
  await app.register(reportsRoutes, { prefix: "/reports" });
  await app.register(auditRoutes, { prefix: "/audit" });
}
