import type { FastifyInstance } from "fastify";
import { requireAdmin } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validation.middleware";
import {
  overdueQuerySchema,
  proofExportQuerySchema,
  type OverdueQuery,
  type ProofExportQuery,
} from "./schema/reports.validation";
import overviewService from "./services/overview.service";
import overdueService from "./services/overdue.service";
import proofExportService from "./services/proof-export.service";

export async function reportsRoutes(app: FastifyInstance) {
  app.get("/overview", { preHandler: requireAdmin }, async () => overviewService.get());

  app.get<{ Querystring: OverdueQuery }>(
    "/overdue",
    { preHandler: [requireAdmin, validate({ query: overdueQuerySchema.query })] },
    async (request) => overdueService.list(request.query),
  );

  app.get<{ Querystring: ProofExportQuery }>(
    "/proof",
    { preHandler: [requireAdmin, validate({ query: proofExportQuerySchema.query })] },
    async (request, reply) => {
      const file = await proofExportService.export(request.query);
      return reply
        .header("Content-Type", file.contentType)
        .header("Content-Disposition", `attachment; filename="${file.fileName}"`)
        .send(file.body);
    },
  );
}
