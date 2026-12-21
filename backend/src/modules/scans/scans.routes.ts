import type { FastifyInstance } from "fastify";
import { authMiddleware } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validation.middleware";
import { AppError } from "../../utils/response/error.response";
import scansService from "./services/scans.service";
import scanPhotosService, { MAX_PHOTO_BYTES, type UploadedPhoto } from "./services/scan-photos.service";
import {
  createScanSchema,
  scanPhotoParamsSchema,
  syncScansSchema,
  type CreateScanBody,
  type SyncScansBody,
} from "./schema/scans.validation";

/** Scan creation, offline sync, own history, and photo upload. The admin proof trail listing lands in a later step. */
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

  app.post<{ Params: { id: string } }>(
    "/:id/photo",
    { preHandler: authMiddleware },
    async (request, reply) => {
      if (!request.authUser) {
        throw new AppError(401, "Unauthorized", "Authentication required");
      }

      const params = scanPhotoParamsSchema.params.safeParse(request.params);
      if (!params.success) {
        throw new AppError(404, "Not Found", "Scan not found");
      }

      if (!request.isMultipart()) {
        throw new AppError(400, "Bad Request", "Send the photo as multipart/form-data in the photo field");
      }

      let file: UploadedPhoto | null = null;
      try {
        const part = await request.file({ limits: { fileSize: MAX_PHOTO_BYTES, files: 1 } });
        if (part) {
          if (part.fieldname !== "photo") {
            throw new AppError(400, "Bad Request", "Attach a photo in the photo field");
          }
          const buffer = await part.toBuffer();
          if (part.file.truncated) {
            throw new AppError(413, "Payload Too Large", "Photo must be 5 MB or smaller");
          }
          file = { buffer, mimetype: part.mimetype };
        }
      } catch (error) {
        if (error instanceof AppError) {
          throw error;
        }
        const code = (error as { code?: string }).code;
        if (code === "FST_REQ_FILE_TOO_LARGE") {
          throw new AppError(413, "Payload Too Large", "Photo must be 5 MB or smaller");
        }
        throw new AppError(400, "Bad Request", "Could not read the uploaded photo");
      }

      const result = await scanPhotosService.upload(request.authUser, params.data.id, file);
      return reply.status(result.created ? 201 : 200).send(result.scan);
    },
  );
}
