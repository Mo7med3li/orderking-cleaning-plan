import type { FastifyInstance } from "fastify";
import { authMiddleware } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validation.middleware";
import { AppError } from "../../utils/response/error.response";
import scansService from "./services/scans.service";
import {
  createScanSchema,
  syncScansSchema,
  type CreateScanBody,
  type SyncScansBody,
} from "./schema/scans.validation";

/** Scan creation, offline sync, and own history. The admin proof trail listing lands in a later step. */
export async function scansRoutes(app: FastifyInstance) {
  app.get("/", async () => {
    throw new AppError(501, "Not Implemented", "GET /scans not wired yet");
  });

  app.post<{ Body: CreateScanBody }>(
    "/",
    { preHandler: [authMiddleware, validate({ body: createScanSchema.body })] },
    async (request, reply) => {
      if (!request.authUser) {
        throw new AppError(401, "Unauthorized", "Authentication required");
      }
      const result = await scansService.create(request.authUser, request.body);
      return reply.status(result.created ? 201 : 200).send(result.scan);
    },
  );

  app.post<{ Body: SyncScansBody }>(
    "/sync",
    { preHandler: [authMiddleware, validate({ body: syncScansSchema.body })] },
    async (request) => {
      if (!request.authUser) {
        throw new AppError(401, "Unauthorized", "Authentication required");
      }
      return scansService.sync(request.authUser, request.body.scans);
    },
  );

  app.get("/mine", { preHandler: authMiddleware }, async (request) => {
    if (!request.authUser) {
      throw new AppError(401, "Unauthorized", "Authentication required");
    }
    return scansService.listMine(request.authUser);
  });
}
