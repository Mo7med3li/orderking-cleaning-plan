import type { FastifyInstance } from "fastify";
import { requireAdmin } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validation.middleware";
import schedulesService from "./services/schedules.service";
import {
  updateScheduleSchema,
  type IdParams,
  type UpdateScheduleBody,
} from "./schema/rooms.validation";

export async function schedulesRoutes(app: FastifyInstance) {
  app.patch<{ Params: IdParams; Body: UpdateScheduleBody }>(
    "/:id",
    {
      preHandler: [
        requireAdmin,
        validate({ params: updateScheduleSchema.params, body: updateScheduleSchema.body }),
      ],
    },
    async (request) => schedulesService.update(request.params.id, request.body),
  );
}
