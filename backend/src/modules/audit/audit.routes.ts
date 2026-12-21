import type { FastifyInstance } from "fastify";
import { AppError } from "../../utils/response/error.response";

/** Audit chain verification lands in the proof-and-audit step. */
export async function auditRoutes(app: FastifyInstance) {
  app.get("/verify", async () => {
    throw new AppError(501, "Not Implemented", "GET /audit/verify not wired yet");
  });
}
