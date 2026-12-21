import type { FastifyInstance } from "fastify";
import { AppError } from "../../utils/response/error.response";

/** Room routes and GET /staff are implemented in the rooms-and-schedules step. */
export async function roomsRoutes(app: FastifyInstance) {
  app.get("/", async () => {
    throw new AppError(501, "Not Implemented", "GET /rooms not wired yet");
  });

  app.post("/", async () => {
    throw new AppError(501, "Not Implemented", "POST /rooms not wired yet");
  });

  app.patch("/:id", async () => {
    throw new AppError(501, "Not Implemented", "PATCH /rooms/:id not wired yet");
  });

  app.post("/:id/schedules", async () => {
    throw new AppError(501, "Not Implemented", "POST /rooms/:id/schedules not wired yet");
  });
}

/** GET /staff lists cleaning staff for the assignment dropdown. */
export async function staffRoutes(app: FastifyInstance) {
  app.get("/staff", async () => {
    throw new AppError(501, "Not Implemented", "GET /staff not wired yet");
  });
}
