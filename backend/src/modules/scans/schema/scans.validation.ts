import { z } from "zod";

const checklistItemSchema = z.union([
  z.string().trim().min(1, "Checklist item cannot be empty").max(200, "Checklist item is too long"),
  z
    .object({
      item: z.string().trim().min(1, "Checklist item cannot be empty").max(200, "Checklist item is too long"),
      done: z.boolean(),
    })
    .strict(),
]);

export const scanBodySchema = z.object({
  scan_id: z.string().uuid("Invalid scan id"),
  qr_token: z.string().trim().min(1, "QR token is required").max(200, "QR token is too long"),
  scanned_at: z
    .string()
    .datetime({ offset: true, message: "Scanned time must be an ISO date and time with a timezone" }),
  checklist: z.array(checklistItemSchema).max(50, "Checklist can have at most 50 items").nullable().optional(),
  note: z.string().trim().max(1000, "Note is too long").nullable().optional(),
});

export const createScanSchema = {
  body: scanBodySchema,
};

/**
 * The sync envelope only checks that `scans` is an array of at most 100 items.
 * Each item is checked separately by the service, so one invalid item does not reject the batch.
 */
export const syncScansSchema = {
  body: z.object({
    scans: z
      .array(z.unknown(), { error: "scans must be an array" })
      .min(1, "Send at least one scan")
      .max(100, "Sync can include at most 100 scans"),
  }),
};

export const scanPhotoParamsSchema = {
  params: z.object({
    id: z.string().uuid(),
  }),
};

export type CreateScanBody = z.infer<typeof scanBodySchema>;
export type ScanPhotoParams = z.infer<typeof scanPhotoParamsSchema.params>;
export type SyncScansBody = z.infer<typeof syncScansSchema.body>;
