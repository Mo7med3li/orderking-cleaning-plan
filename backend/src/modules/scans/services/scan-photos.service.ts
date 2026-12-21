import { getSupabaseService } from "../../../lib/supabase";
import { AppError } from "../../../utils/response/error.response";
import { ROLES } from "../../../common/enums/roles.enum";
import type { ScanRow, ScanUser } from "./scans.service";

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const SIGNED_URL_SECONDS = 10 * 60;

const SCAN_COLUMNS =
  "id, room_id, staff_id, schedule_id, scanned_at, received_at, checklist, photo_path, note";

export type ScanWithPhotoUrl<T extends { photo_path: string | null }> = T & {
  photo_url: string | null;
};

export type UploadedPhoto = {
  buffer: Buffer;
  mimetype: string;
};

type ImageType = {
  extension: "jpg" | "png" | "webp";
  contentType: "image/jpeg" | "image/png" | "image/webp";
};

function photoBucket(): string {
  return process.env.SUPABASE_PHOTO_BUCKET || "scan-photos";
}

/** Identifies the image from its first bytes, so the declared type or file name cannot fake it. */
export function detectImageType(buffer: Buffer): ImageType | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { extension: "jpg", contentType: "image/jpeg" };
  }
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return { extension: "png", contentType: "image/png" };
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { extension: "webp", contentType: "image/webp" };
  }
  return null;
}

async function loadScan(id: string): Promise<ScanRow | null> {
  const { data, error } = await getSupabaseService()
    .from("scans")
    .select(SCAN_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("Could not load scan", { code: error.code, message: error.message });
    throw new AppError(500, "Internal Server Error", "Could not load scan");
  }
  return (data as ScanRow | null) ?? null;
}

/** Adds the photo audit row unless it already exists, so a retry can finish a failed audit write. */
async function ensurePhotoAudit(scanId: string, photoPath: string): Promise<void> {
  const service = getSupabaseService();
  const { data, error } = await service
    .from("audit_log")
    .select("seq")
    .eq("scan_id", scanId)
    .eq("action", "scan.photo_added")
    .limit(1);

  if (error) {
    console.error("Could not check photo audit row", { code: error.code, message: error.message });
    throw new AppError(500, "Internal Server Error", "Photo was saved, but its audit record could not be checked. Try uploading the photo again.");
  }
  if (data && data.length > 0) {
    return;
  }

  const { error: insertError } = await service.from("audit_log").insert({
    scan_id: scanId,
    action: "scan.photo_added",
    payload: { scan_id: scanId, photo_path: photoPath },
  });

  if (insertError) {
    console.error("Could not write photo audit row", { code: insertError.code, message: insertError.message });
    throw new AppError(500, "Internal Server Error", "Photo was saved, but its audit record was not written. Try uploading the photo again.");
  }
}

/** Creates short-lived signed URLs for the given photo paths in one storage request. */
export async function createSignedPhotoUrls(paths: string[]): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  const unique = [...new Set(paths)];
  if (unique.length === 0) {
    return urls;
  }

  try {
    const { data, error } = await getSupabaseService()
      .storage.from(photoBucket())
      .createSignedUrls(unique, SIGNED_URL_SECONDS);

    if (error) {
      console.error("Could not create signed photo URLs", { message: error.message });
      return urls;
    }

    for (const item of data ?? []) {
      if (item.path && item.signedUrl && !item.error) {
        urls.set(item.path, item.signedUrl);
      } else if (item.error) {
        console.error("Could not create signed photo URL", { path: item.path, message: item.error });
      }
    }
  } catch (error) {
    console.error("Could not create signed photo URLs", {
      message: error instanceof Error ? error.message : String(error),
    });
  }
  return urls;
}

export async function withPhotoUrls<T extends { photo_path: string | null }>(
  scans: T[],
): Promise<ScanWithPhotoUrl<T>[]> {
  const urls = await createSignedPhotoUrls(
    scans.map((scan) => scan.photo_path).filter((path): path is string => Boolean(path)),
  );
  return scans.map((scan) => ({
    ...scan,
    photo_url: scan.photo_path ? (urls.get(scan.photo_path) ?? null) : null,
  }));
}

class ScanPhotosService {
  upload = async (
    user: ScanUser,
    scanId: string,
    file: UploadedPhoto | null,
  ): Promise<{ scan: ScanWithPhotoUrl<ScanRow>; created: boolean }> => {
    const id = scanId.toLowerCase();
    const scan = await loadScan(id);
    if (!scan) {
      throw new AppError(404, "Not Found", "Scan not found");
    }

    if (user.role !== ROLES.ADMIN && scan.staff_id !== user.id) {
      throw new AppError(403, "Forbidden", "You can only add a photo to your own scan");
    }

    if (!file || file.buffer.length === 0) {
      throw new AppError(400, "Bad Request", "Attach a photo in the photo field");
    }
    if (file.buffer.length > MAX_PHOTO_BYTES) {
      throw new AppError(413, "Payload Too Large", "Photo must be 5 MB or smaller");
    }

    const image = detectImageType(file.buffer);
    if (!image) {
      throw new AppError(400, "Bad Request", "Photo must be a JPEG, PNG, or WebP image");
    }

    if (scan.photo_path) {
      await ensurePhotoAudit(scan.id, scan.photo_path);
      const [withUrl] = await withPhotoUrls([scan]);
      return { scan: withUrl as ScanWithPhotoUrl<ScanRow>, created: false };
    }

    const service = getSupabaseService();
    const bucket = service.storage.from(photoBucket());
    const path = `${scan.id}.${image.extension}`;

    // upsert lets a retry replace a file left behind when an earlier attempt failed before saving photo_path.
    const { error: uploadError } = await bucket.upload(path, file.buffer, {
      contentType: image.contentType,
      upsert: true,
    });

    if (uploadError) {
      console.error("Photo upload failed", { scan_id: scan.id, message: uploadError.message });
      throw new AppError(
        502,
        "Bad Gateway",
        "Photo was not uploaded. The scan is saved; try uploading the photo again.",
      );
    }

    const { data: updated, error: updateError } = await service
      .from("scans")
      .update({ photo_path: path })
      .eq("id", scan.id)
      .is("photo_path", null)
      .select(SCAN_COLUMNS)
      .maybeSingle();

    if (updateError) {
      console.error("Could not save photo path", { scan_id: scan.id, code: updateError.code, message: updateError.message });
      const { error: removeError } = await bucket.remove([path]);
      if (removeError) {
        console.error("Could not remove uploaded photo after failed save", { path, message: removeError.message });
      }
      throw new AppError(500, "Internal Server Error", "Could not save photo. The scan is saved; try uploading the photo again.");
    }

    let saved = updated as ScanRow | null;
    let created = true;

    if (!saved) {
      // Another request attached a photo to this scan first.
      saved = await loadScan(scan.id);
      created = false;
      if (!saved?.photo_path) {
        throw new AppError(500, "Internal Server Error", "Could not save photo. The scan is saved; try uploading the photo again.");
      }
    }

    await ensurePhotoAudit(saved.id, saved.photo_path as string);
    const [withUrl] = await withPhotoUrls([saved]);
    return { scan: withUrl as ScanWithPhotoUrl<ScanRow>, created };
  };
}

export default new ScanPhotosService();
