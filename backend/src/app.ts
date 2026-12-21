import Fastify from "fastify";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import { config } from "dotenv";
import { resolve } from "node:path";

import { errorHandler } from "./middlewares/error-handler";
import { registerModules } from "./modules";

config({ path: resolve(process.cwd(), ".env") });

export async function bootstrap() {
  const app = Fastify({ logger: true });
  const port = Number(process.env.PORT) || 3000;

  // Default @fastify/cors methods are only GET,HEAD,POST. Room and schedule
  // edits use PATCH, so the browser preflight must allow it.
  await app.register(cors, {
    origin: true,
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"],
  });
  // Scan photos: one image per request, at most 5 MB.
  await app.register(multipart, {
    throwFileSizeLimit: true,
    limits: {
      fileSize: 5 * 1024 * 1024,
      files: 1,
    },
  });
  app.setErrorHandler(errorHandler);

  app.get("/", async () => ({
    message: `Welcome to ${process.env.APPLICATION_NAME ?? "OrderKing Cleaning Plan API"}`,
  }));

  app.get("/health", async () => ({
    status: "ok",
  }));

  await registerModules(app);

  await app.listen({ port, host: "0.0.0.0" });
}
