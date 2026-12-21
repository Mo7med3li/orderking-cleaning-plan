import type { FastifyInstance } from "fastify";
import { AppError } from "../../utils/response/error.response";

/** Overview, overdue, and proof exports land in the proof-and-audit step. */
export async function reportsRoutes(app: FastifyInstance) {
  app.get("/overview", async () => {
    throw new AppError(501, "Not Implemented", "GET /reports/overview not wired yet");
  });

  app.get("/overdue", async () => {
    throw new AppError(501, "Not Implemented", "GET /reports/overdue not wired yet");
  });

  app.get("/proof", async () => {
    throw new AppError(501, "Not Implemented", "GET /reports/proof not wired yet");
  });
}
