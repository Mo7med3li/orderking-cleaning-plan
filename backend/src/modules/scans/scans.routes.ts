import type { FastifyInstance } from "fastify";
import { AppError } from "../../utils/response/error.response";

/** Scan creation, offline sync, history, and proof trail listing land in later steps. */
export async function scansRoutes(app: FastifyInstance) {
  app.get("/", async () => {
    throw new AppError(501, "Not Implemented", "GET /scans not wired yet");
  });

  app.post("/", async () => {
    throw new AppError(501, "Not Implemented", "POST /scans not wired yet");
  });

  app.post("/sync", async () => {
    throw new AppError(501, "Not Implemented", "POST /scans/sync not wired yet");
  });

  app.get("/mine", async () => {
    throw new AppError(501, "Not Implemented", "GET /scans/mine not wired yet");
  });
}
