import type { FastifyInstance } from "fastify";
import { AppError } from "../../utils/response/error.response";

/** Schedule editing is implemented in the rooms-and-schedules step. */
export async function schedulesRoutes(app: FastifyInstance) {
  app.patch("/:id", async () => {
    throw new AppError(501, "Not Implemented", "PATCH /schedules/:id not wired yet");
  });
}
