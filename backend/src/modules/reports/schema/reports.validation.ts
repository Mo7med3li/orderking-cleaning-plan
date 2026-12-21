import { z } from "zod";
import { dateStringSchema } from "../../scans/schema/scans.validation";

const dateRangeCheck = (query: { from?: string; to?: string }) =>
  query.from === undefined || query.to === undefined || query.from <= query.to;

const MAX_OVERDUE_DAYS = 31;

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1;
}

export const overdueQuerySchema = {
  query: z
    .object({
      from: dateStringSchema.optional(),
      to: dateStringSchema.optional(),
    })
    .refine(dateRangeCheck, { message: "from must be on or before to", path: ["from"] })
    .refine(
      (query) => query.from === undefined || query.to === undefined || daysBetween(query.from, query.to) <= MAX_OVERDUE_DAYS,
      { message: `Date range can include at most ${MAX_OVERDUE_DAYS} days`, path: ["to"] },
    ),
};

export const proofExportQuerySchema = {
  query: z
    .object({
      roomId: z.string().uuid("Invalid room id").optional(),
      from: dateStringSchema.optional(),
      to: dateStringSchema.optional(),
      format: z.enum(["pdf", "csv"], { error: "format must be pdf or csv" }),
    })
    .refine(dateRangeCheck, { message: "from must be on or before to", path: ["from"] }),
};

export type OverdueQuery = z.infer<typeof overdueQuerySchema.query>;
export type ProofExportQuery = z.infer<typeof proofExportQuerySchema.query>;
