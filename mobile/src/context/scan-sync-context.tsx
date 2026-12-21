import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AppState } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError } from "../api/client";
import {
  syncScansApi,
  uploadScanPhotoApi,
  type ChecklistItem,
  type PhotoUpload,
} from "../api/scans.api";
import {
  addToQueue,
  loadQueue,
  persistPhoto,
  queuedPhotoForUpload,
  removeFromQueue,
  updateQueuedScan,
  type QueuedScan,
} from "../lib/offline-queue";
import { checkOnline, subscribeToNetwork } from "../lib/network";
import { useAuth } from "./auth-context";

const SYNC_BATCH_SIZE = 100;

type QueueInput = {
  scan_id: string;
  qr_token: string;
  scanned_at: string;
  checklist: ChecklistItem[] | null;
  note: string | null;
  photo: PhotoUpload | null;
  scanSynced?: boolean;
};

type ScanSyncContextValue = {
  items: QueuedScan[];
  pendingCount: number;
  failedCount: number;
  isOnline: boolean;
  isSyncing: boolean;
  queueScan: (input: QueueInput) => Promise<void>;
  syncNow: () => Promise<void>;
  retryFailed: (scanId: string) => Promise<void>;
  removeQueued: (scanId: string) => Promise<void>;
};

const ScanSyncContext = createContext<ScanSyncContextValue | null>(null);

function statusOf(error: unknown): number {
  return error instanceof ApiError ? error.status : 0;
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** Client errors other than 401 will fail again with the same data, so they are marked failed instead of retried. */
function isPermanentRejection(status: number): boolean {
  return status >= 400 && status < 500 && status !== 401 && status !== 408 && status !== 429;
}

export function ScanSyncProvider({ children }: { children: ReactNode }) {
  const { token, user } = useAuth();
  const userId = user?.id ?? null;
  const queryClient = useQueryClient();
  const [items, setItems] = useState<QueuedScan[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const syncing = useRef(false);
  const session = useRef({ token, userId });
  session.current = { token, userId };

  const reload = useCallback(async () => {
    if (!userId) {
      setItems([]);
      return [];
    }
    try {
      const next = await loadQueue(userId);
      if (session.current.userId === userId) {
        setItems(next);
      }
      return next;
    } catch (error) {
      console.warn("Could not load offline scans", error);
      throw error;
    }
  }, [userId]);

  const uploadQueuedPhoto = useCallback(
    async (currentToken: string, currentUser: string, item: QueuedScan): Promise<boolean> => {
      if (!item.photo) return true;
      try {
        await uploadScanPhotoApi(currentToken, item.scan_id, queuedPhotoForUpload(item.photo));
        return true;
      } catch (error) {
        const status = statusOf(error);
        console.warn(`Could not upload queued photo for ${item.scan_id} (status ${status})`, error);
        if (status === 401) throw error;
        if (isPermanentRejection(status)) {
          await updateQueuedScan(currentUser, item.scan_id, {
            scanSynced: true,
            status: "failed",
            failureMessage: `The scan was saved, but the photo was rejected. ${messageOf(error, "")}`.trim(),
          });
          return false;
        }
        await updateQueuedScan(currentUser, item.scan_id, { scanSynced: true, status: "pending" });
        return false;
      }
    },
    [],
  );

  const syncNow = useCallback(async () => {
    const currentToken = session.current.token;
    const currentUser = session.current.userId;
    if (!currentToken || !currentUser || syncing.current) return;
    if (!(await checkOnline())) return;

    syncing.current = true;
    setIsSyncing(true);
    let syncedAny = false;

    try {
      const queued = (await loadQueue(currentUser)).filter((item) => item.status === "pending");

      const photoOnly = queued.filter((item) => item.scanSynced);
      for (const item of photoOnly) {
        const uploaded = await uploadQueuedPhoto(currentToken, currentUser, item);
        if (uploaded) {
          await removeFromQueue(currentUser, item.scan_id);
        }
      }

      const scansToSend = queued.filter((item) => !item.scanSynced);
      for (let start = 0; start < scansToSend.length; start += SYNC_BATCH_SIZE) {
        const batch = scansToSend.slice(start, start + SYNC_BATCH_SIZE);
        const response = await syncScansApi(
          currentToken,
          batch.map((item) => ({
            scan_id: item.scan_id,
            qr_token: item.qr_token,
            scanned_at: item.scanned_at,
            checklist: item.checklist,
            note: item.note,
          })),
        );

        for (const result of response.results) {
          const item = batch[result.index];
          if (!item) continue;

          if (result.status === "failed") {
            if (isPermanentRejection(result.statusCode)) {
              await updateQueuedScan(currentUser, item.scan_id, {
                status: "failed",
                failureMessage: result.message,
              });
            }
            continue;
          }

          syncedAny = true;
          const photoUploaded = await uploadQueuedPhoto(currentToken, currentUser, item);
          if (photoUploaded) {
            await removeFromQueue(currentUser, item.scan_id);
          }
        }
      }
    } catch (error) {
      const status = statusOf(error);
      console.warn(`Could not sync offline scans (status ${status})`, error);
    } finally {
      syncing.current = false;
      setIsSyncing(false);
      await reload().catch(() => undefined);
      if (syncedAny) {
        void queryClient.invalidateQueries({ queryKey: ["my-rooms"] });
        void queryClient.invalidateQueries({ queryKey: ["my-scans"] });
      }
    }
  }, [queryClient, reload, uploadQueuedPhoto]);

  const queueScan = useCallback(
    async (input: QueueInput) => {
      if (!userId) {
        throw new Error("Sign in again before saving this scan.");
      }
      const photo = input.photo ? await persistPhoto(input.scan_id, input.photo) : null;
      await addToQueue({
        userId,
        scan_id: input.scan_id,
        qr_token: input.qr_token,
        scanned_at: input.scanned_at,
        checklist: input.checklist,
        note: input.note,
        photo,
        scanSynced: input.scanSynced === true,
        status: "pending",
        failureMessage: null,
        queuedAt: new Date().toISOString(),
      });
      await reload();
    },
    [reload, userId],
  );

  const retryFailed = useCallback(
    async (scanId: string) => {
      if (!userId) return;
      try {
        await updateQueuedScan(userId, scanId, { status: "pending", failureMessage: null });
        await reload();
        await syncNow();
      } catch (error) {
        console.warn("Could not retry the queued scan", error);
      }
    },
    [reload, syncNow, userId],
  );

  const removeQueued = useCallback(
    async (scanId: string) => {
      if (!userId) return;
      try {
        await removeFromQueue(userId, scanId);
        await reload();
      } catch (error) {
        console.warn("Could not remove the queued scan", error);
      }
    },
    [reload, userId],
  );

  useEffect(() => {
    void reload()
      .then(() => {
        if (token && userId) void syncNow();
      })
      .catch(() => undefined);
  }, [reload, syncNow, token, userId]);

  useEffect(() => {
    return subscribeToNetwork((online) => {
      setIsOnline(online);
      if (online) {
        void syncNow();
      }
    });
  }, [syncNow]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void syncNow();
      }
    });
    return () => subscription.remove();
  }, [syncNow]);

  const value = useMemo<ScanSyncContextValue>(
    () => ({
      items,
      pendingCount: items.filter((item) => item.status === "pending").length,
      failedCount: items.filter((item) => item.status === "failed").length,
      isOnline,
      isSyncing,
      queueScan,
      syncNow,
      retryFailed,
      removeQueued,
    }),
    [items, isOnline, isSyncing, queueScan, syncNow, retryFailed, removeQueued],
  );

  return <ScanSyncContext.Provider value={value}>{children}</ScanSyncContext.Provider>;
}

export function useScanSync(): ScanSyncContextValue {
  const context = useContext(ScanSyncContext);
  if (!context) {
    throw new Error("useScanSync must be used inside ScanSyncProvider");
  }
  return context;
}
