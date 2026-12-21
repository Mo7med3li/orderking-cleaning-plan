import AsyncStorage from "@react-native-async-storage/async-storage";
import { Directory, File, Paths } from "expo-file-system";
import { Platform } from "react-native";
import type { ChecklistItem, PhotoUpload } from "../api/scans.api";

const QUEUE_KEY = "orderking_offline_scan_queue";
const PHOTO_DIRECTORY = "offline-scan-photos";

export type QueuedPhoto = {
  uri: string;
  name: string;
  type: string;
  /** True when the file was copied into app storage and should be deleted after upload. */
  storedCopy: boolean;
};

export type QueuedScanStatus = "pending" | "failed";

export type QueuedScan = {
  userId: string;
  scan_id: string;
  qr_token: string;
  scanned_at: string;
  checklist: ChecklistItem[] | null;
  note: string | null;
  photo: QueuedPhoto | null;
  /** True after the server accepted the scan and only its photo still needs uploading. */
  scanSynced: boolean;
  status: QueuedScanStatus;
  failureMessage: string | null;
  queuedAt: string;
};

let writeChain: Promise<unknown> = Promise.resolve();

/** Runs queue changes one after another so two writes cannot overwrite each other. */
function withQueueLock<T>(operation: () => Promise<T>): Promise<T> {
  const next = writeChain.then(operation, operation);
  writeChain = next.catch(() => undefined);
  return next;
}

async function readAll(): Promise<QueuedScan[]> {
  const raw = await AsyncStorage.getItem(QUEUE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as QueuedScan[]) : [];
  } catch (error) {
    console.warn("Could not read the saved offline scan queue", error);
    throw new Error("Could not read saved offline scans.");
  }
}

async function writeAll(items: QueuedScan[]): Promise<void> {
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(items));
}

export function loadQueue(userId: string): Promise<QueuedScan[]> {
  return withQueueLock(async () => (await readAll()).filter((item) => item.userId === userId));
}

export function addToQueue(item: QueuedScan): Promise<void> {
  return withQueueLock(async () => {
    const items = await readAll();
    const withoutSame = items.filter(
      (existing) => !(existing.userId === item.userId && existing.scan_id === item.scan_id),
    );
    await writeAll([...withoutSame, item]);
  });
}

export function updateQueuedScan(
  userId: string,
  scanId: string,
  changes: Partial<QueuedScan>,
): Promise<void> {
  return withQueueLock(async () => {
    const items = await readAll();
    await writeAll(
      items.map((item) =>
        item.userId === userId && item.scan_id === scanId ? { ...item, ...changes } : item,
      ),
    );
  });
}

export function removeFromQueue(userId: string, scanId: string): Promise<void> {
  return withQueueLock(async () => {
    const items = await readAll();
    const removed = items.find((item) => item.userId === userId && item.scan_id === scanId);
    await writeAll(items.filter((item) => !(item.userId === userId && item.scan_id === scanId)));
    if (removed?.photo) {
      deleteStoredPhoto(removed.photo);
    }
  });
}

function extensionFor(type: string): string {
  if (type === "image/png") return "png";
  if (type === "image/webp") return "webp";
  return "jpg";
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read the photo"));
    reader.readAsDataURL(blob);
  });
}

/**
 * Keeps a copy of the photo that survives an app restart.
 * On a phone the file is copied into the app's document folder.
 * On the web the image is stored as a data URL inside the queue.
 */
export async function persistPhoto(scanId: string, photo: PhotoUpload): Promise<QueuedPhoto> {
  if (Platform.OS === "web") {
    const blob = photo.file ?? (await (await fetch(photo.uri)).blob());
    return {
      uri: await blobToDataUrl(blob),
      name: photo.name,
      type: photo.type,
      storedCopy: false,
    };
  }

  const directory = new Directory(Paths.document, PHOTO_DIRECTORY);
  if (!directory.exists) {
    directory.create({ intermediates: true, idempotent: true });
  }
  const destination = new File(directory, `${scanId}.${extensionFor(photo.type)}`);
  await new File(photo.uri).copy(destination, { overwrite: true });
  return {
    uri: destination.uri,
    name: photo.name,
    type: photo.type,
    storedCopy: true,
  };
}

export function deleteStoredPhoto(photo: QueuedPhoto): void {
  if (!photo.storedCopy || Platform.OS === "web") return;
  try {
    const file = new File(photo.uri);
    if (file.exists) {
      file.delete();
    }
  } catch (error) {
    console.warn("Could not delete a stored offline photo", error);
  }
}

export function queuedPhotoForUpload(photo: QueuedPhoto): PhotoUpload {
  return { uri: photo.uri, name: photo.name, type: photo.type };
}
