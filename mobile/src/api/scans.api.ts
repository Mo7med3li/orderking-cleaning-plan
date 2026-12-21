import { File as LocalFile } from "expo-file-system";
import { Platform } from "react-native";
import { apiRequest, apiUpload } from "./client";

export type ChecklistItem = {
  item: string;
  done: boolean;
};

export type CreateScanInput = {
  scan_id: string;
  qr_token: string;
  scanned_at: string;
  checklist?: ChecklistItem[] | null;
  note?: string | null;
};

export type Scan = {
  id: string;
  room_id: string;
  staff_id: string;
  schedule_id: string | null;
  scanned_at: string;
  received_at: string;
  checklist: unknown[] | null;
  photo_path: string | null;
  photo_url: string | null;
  note: string | null;
};

export type PhotoUpload = {
  uri: string;
  name: string;
  type: string;
  /** Present on web, where the picker returns the browser File. */
  file?: File;
};

export type SyncItemResult =
  | { index: number; scan_id: string | null; status: "created" | "duplicate"; scan: Scan }
  | { index: number; scan_id: string | null; status: "failed"; statusCode: number; message: string };

export type HistoryScan = Scan & {
  room: { name: string; floor: number } | null;
};

/** The signed-in user's scans, newest first, with the room name and floor. */
export function listMyScansApi(token: string) {
  return apiRequest<HistoryScan[]>("/scans/mine", { token });
}

/** Saves a scan. Sending the same scan_id again returns the scan already saved. */
export function createScanApi(token: string, input: CreateScanInput) {
  return apiRequest<Scan>("/scans", { method: "POST", body: input, token });
}

/** Sends queued offline scans together. Each item gets its own result, so one rejected scan does not reject the others. */
export function syncScansApi(token: string, scans: CreateScanInput[]) {
  return apiRequest<{ results: SyncItemResult[] }>("/scans/sync", {
    method: "POST",
    body: { scans },
    token,
  });
}

/** Uploads the optional photo for a saved scan in the multipart field named photo. */
export async function uploadScanPhotoApi(token: string, scanId: string, photo: PhotoUpload) {
  const form = new FormData();

  if (Platform.OS === "web") {
    const file = photo.file ?? (await (await fetch(photo.uri)).blob());
    form.append("photo", file, photo.name);
  } else {
    // Expo's fetch reads file parts through bytes(). The older React Native
    // { uri, name, type } part is rejected before the request is sent.
    form.append("photo", new LocalFile(photo.uri) as unknown as Blob, photo.name);
  }

  return apiUpload<Scan>(`/scans/${scanId}/photo`, form, { token });
}
