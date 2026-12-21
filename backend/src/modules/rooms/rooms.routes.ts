import type { FastifyInstance } from "fastify";
import { authMiddleware, requireAdmin } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validation.middleware";
import { AppError } from "../../utils/response/error.response";
import roomsService from "./services/rooms.service";
import schedulesService from "./services/schedules.service";
import staffService from "./services/staff.service";
import {
  createRoomSchema,
  createScheduleSchema,
  roomIdSchema,
  updateRoomSchema,
  type CreateRoomBody,
  type CreateScheduleBody,
  type IdParams,
  type UpdateRoomBody,
} from "./schema/rooms.validation";

export async function roomsRoutes(app: FastifyInstance) {
  app.get("/", { preHandler: authMiddleware }, async (request) => {
    if (!request.authUser) {
      throw new AppError(401, "Unauthorized", "Authentication required");
    }
    return roomsService.list(request.authUser);
  });

  app.post<{ Body: CreateRoomBody }>(
    "/",
    { preHandler: [requireAdmin, validate({ body: createRoomSchema.body })] },
    async (request, reply) => {
      const room = await roomsService.create(request.body);
      return reply.status(201).send(room);
    },
  );

  app.patch<{ Params: IdParams; Body: UpdateRoomBody }>(
    "/:id",
    {
      preHandler: [
        requireAdmin,
        validate({ params: updateRoomSchema.params, body: updateRoomSchema.body }),
      ],
    },
    async (request) => roomsService.update(request.params.id, request.body),
  );

  app.post<{ Params: IdParams; Body: CreateScheduleBody }>(
    "/:id/schedules",
    {
      preHandler: [
        requireAdmin,
        validate({ params: roomIdSchema.params, body: createScheduleSchema.body }),
      ],
    },
    async (request, reply) => {
      const schedule = await schedulesService.create(request.params.id, request.body);
      return reply.status(201).send(schedule);
    },
  );
}

/** GET /staff lists cleaning staff for the assignment dropdown. */
export async function staffRoutes(app: FastifyInstance) {
  app.get("/staff", { preHandler: requireAdmin }, async () => staffService.list());
}
