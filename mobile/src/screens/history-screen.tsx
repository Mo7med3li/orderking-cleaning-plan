import { useMemo, useState } from "react";
import {
  Image,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { listMyRoomsApi } from "../api/rooms.api";
import type { ChecklistItem, HistoryScan } from "../api/scans.api";
import { useAuth } from "../context/auth-context";
import { useScanSync } from "../context/scan-sync-context";
import { useMyScans } from "../hooks/use-my-scans";
import type { QueuedScan } from "../lib/offline-queue";
import { authColors, colors } from "../theme/tokens";
import { RoomCardSkeleton } from "../ui/Skeleton";
import { StateMessage } from "../ui/StateMessage";

type HistoryRow =
  | { kind: "saved"; id: string; scan: HistoryScan; photoPending: QueuedScan | null }
  | { kind: "queued"; id: string; item: QueuedScan; roomName: string; floor: number | null };

type HistorySection = {
  title: string;
  data: HistoryRow[];
};

function checklistItems(value: unknown): ChecklistItem[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is ChecklistItem =>
      Boolean(item) &&
      typeof item === "object" &&
      typeof (item as ChecklistItem).item === "string" &&
      typeof (item as ChecklistItem).done === "boolean",
  );
}

function dayKey(value: string): string {
  const date = new Date(value);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function dayTitle(value: string): string {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (dayKey(value) === dayKey(today.toISOString())) return "Today";
  if (dayKey(value) === dayKey(yesterday.toISOString())) return "Yesterday";
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: date.getFullYear() === today.getFullYear() ? undefined : "numeric",
  });
}

function formatTime(value: string): string {
  return new Date(value).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

function checklistText(items: ChecklistItem[]): string | null {
  if (items.length === 0) return null;
  return `${items.filter((item) => item.done).length} of ${items.length} done`;
}

function ScanPhoto({ uri }: { uri: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <View style={[styles.photo, styles.photoMissing]}>
        <Text style={styles.photoMissingText}>Photo unavailable</Text>
      </View>
    );
  }
  return (
    <Image
      source={{ uri }}
      style={styles.photo}
      accessibilityLabel="Scan photo"
      onError={() => setFailed(true)}
    />
  );
}

function Details({
  checklist,
  note,
}: {
  checklist: ChecklistItem[];
  note: string | null;
}) {
  const progress = checklistText(checklist);
  return (
    <>
      {progress ? <Text style={styles.meta}>Checklist: {progress}</Text> : null}
      {note ? (
        <Text style={styles.note} numberOfLines={3}>
          {note}
        </Text>
      ) : null}
    </>
  );
}

function SavedCard({ scan, photoPending }: { scan: HistoryScan; photoPending: QueuedScan | null }) {
  const checklist = checklistItems(scan.checklist);
  return (
    <View style={styles.card}>
      <View style={styles.cardBody}>
        <View style={styles.cardTop}>
          <Text style={styles.roomName} numberOfLines={2}>
            {scan.room?.name ?? "Room"}
          </Text>
          <Text style={styles.time}>{formatTime(scan.scanned_at)}</Text>
        </View>
        {scan.room ? <Text style={styles.meta}>Floor {scan.room.floor}</Text> : null}
        <Details checklist={checklist} note={scan.note} />
        {photoPending ? (
          <Text style={[styles.syncLabel, photoPending.status === "failed" && styles.syncFailed]}>
            {photoPending.status === "failed"
              ? `Photo not synced: ${photoPending.failureMessage ?? "The photo was rejected."}`
              : "Photo pending sync"}
          </Text>
        ) : scan.photo_path && !scan.photo_url ? (
          <Text style={styles.meta}>Photo unavailable</Text>
        ) : null}
      </View>
      {scan.photo_url ? <ScanPhoto uri={scan.photo_url} /> : null}
    </View>
  );
}

function QueuedCard({
  item,
  roomName,
  floor,
}: {
  item: QueuedScan;
  roomName: string;
  floor: number | null;
}) {
  const failed = item.status === "failed";
  return (
    <View style={[styles.card, styles.queuedCard]}>
      <View style={styles.cardBody}>
        <View style={styles.cardTop}>
          <Text style={styles.roomName} numberOfLines={2}>
            {roomName}
          </Text>
          <Text style={styles.time}>{formatTime(item.scanned_at)}</Text>
        </View>
        {floor !== null ? <Text style={styles.meta}>Floor {floor}</Text> : null}
        <Text style={[styles.syncLabel, failed && styles.syncFailed]}>
          {failed
            ? `Sync failed: ${item.failureMessage ?? "The server rejected this scan."}`
            : item.scanSynced
              ? "Scan saved, photo pending sync"
              : "Pending sync"}
        </Text>
        <Details checklist={checklistItems(item.checklist)} note={item.note} />
      </View>
      {item.photo ? <ScanPhoto uri={item.photo.uri} /> : null}
    </View>
  );
}

export function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const { scans, hasLoaded, isLoading, isRefreshing, error, refresh, retry } = useMyScans();
  const { items: queuedItems } = useScanSync();

  const roomsQuery = useQuery({
    queryKey: ["my-rooms", token],
    queryFn: () => listMyRoomsApi(token as string),
    enabled: Boolean(token) && queuedItems.length > 0,
  });

  const sections = useMemo<HistorySection[]>(() => {
    const savedIds = new Set(scans.map((scan) => scan.id));
    const queuedById = new Map(queuedItems.map((item) => [item.scan_id, item]));
    const result: HistorySection[] = [];

    const waiting = queuedItems
      .filter((item) => !(item.scanSynced && savedIds.has(item.scan_id)))
      .slice()
      .sort((a, b) => b.scanned_at.localeCompare(a.scanned_at))
      .map<HistoryRow>((item) => {
        const room = roomsQuery.data?.find((candidate) => candidate.qr_token === item.qr_token);
        return {
          kind: "queued",
          id: `queued-${item.scan_id}`,
          item,
          roomName: room?.name ?? item.qr_token,
          floor: room?.floor ?? null,
        };
      });

    if (waiting.length > 0) {
      result.push({ title: "Waiting to sync", data: waiting });
    }

    const saved = scans
      .slice()
      .sort((a, b) => b.scanned_at.localeCompare(a.scanned_at));

    for (const scan of saved) {
      const title = dayTitle(scan.scanned_at);
      const queued = queuedById.get(scan.id);
      const row: HistoryRow = {
        kind: "saved",
        id: scan.id,
        scan,
        photoPending: queued?.scanSynced ? queued : null,
      };
      const last = result[result.length - 1];
      if (last && last.title === title && last.title !== "Waiting to sync") {
        last.data.push(row);
      } else {
        result.push({ title, data: [row] });
      }
    }

    return result;
  }, [queuedItems, roomsQuery.data, scans]);

  const header = (
    <View>
      <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
        <Text style={styles.eyebrow}>Cleaning Plan</Text>
        <Text style={styles.title}>History</Text>
        <Text style={styles.subtitle}>
          {hasLoaded
            ? `${scans.length} saved ${scans.length === 1 ? "scan" : "scans"}`
            : "Your recorded cleanings"}
        </Text>
      </View>
      {error && hasLoaded ? (
        <View style={styles.banner} accessibilityRole="alert">
          <Text style={styles.bannerText}>{error}</Text>
          <Text style={styles.bannerAction} onPress={() => void retry()} accessibilityRole="button">
            Retry
          </Text>
        </View>
      ) : null}
      {error && !hasLoaded && queuedItems.length > 0 ? (
        <View style={styles.errorBlock}>
          <StateMessage
            tone="error"
            title="Could not load saved scans"
            message={error}
            actionLabel="Retry"
            onAction={() => void retry()}
          />
        </View>
      ) : null}
    </View>
  );

  function renderEmpty() {
    if (isLoading && !hasLoaded) {
      return (
        <View style={styles.loading} accessibilityLabel="Loading scan history">
          <RoomCardSkeleton />
          <RoomCardSkeleton />
          <RoomCardSkeleton />
        </View>
      );
    }
    if (error && !hasLoaded) {
      return (
        <StateMessage
          tone="error"
          title="Could not load history"
          message={error}
          actionLabel="Retry"
          onAction={() => void retry()}
        />
      );
    }
    return (
      <StateMessage
        title="No scans yet"
        message="Scans you save will appear here, including scans waiting to sync."
        actionLabel="Refresh"
        onAction={() => void refresh()}
      />
    );
  }

  return (
    <SectionList
      style={styles.list}
      contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 24 }]}
      sections={sections}
      keyExtractor={(row) => row.id}
      renderItem={({ item }) =>
        item.kind === "saved" ? (
          <SavedCard scan={item.scan} photoPending={item.photoPending} />
        ) : (
          <QueuedCard item={item.item} roomName={item.roomName} floor={item.floor} />
        )
      }
      renderSectionHeader={({ section }) => <Text style={styles.sectionTitle}>{section.title}</Text>}
      ListHeaderComponent={header}
      ListEmptyComponent={renderEmpty()}
      stickySectionHeadersEnabled={false}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => void refresh()}
          tintColor={authColors.blue}
          colors={[authColors.blue]}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    backgroundColor: authColors.page,
  },
  listContent: {
    flexGrow: 1,
  },
  header: {
    backgroundColor: authColors.navy,
    paddingHorizontal: 20,
    paddingBottom: 22,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  eyebrow: {
    color: authColors.headerText,
    fontSize: 13,
    fontWeight: "600",
  },
  title: {
    marginTop: 4,
    color: "#ffffff",
    fontSize: 28,
    fontWeight: "800",
  },
  subtitle: {
    marginTop: 4,
    color: authColors.headerText,
    fontSize: 14,
  },
  sectionTitle: {
    marginHorizontal: 20,
    marginTop: 18,
    marginBottom: 8,
    color: authColors.navy,
    fontSize: 15,
    fontWeight: "700",
  },
  card: {
    marginHorizontal: 20,
    marginBottom: 12,
    backgroundColor: colors.surfaceRaised,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    gap: 12,
  },
  queuedCard: {
    borderWidth: 1,
    borderColor: "#fcd9a4",
  },
  cardBody: {
    flex: 1,
    gap: 4,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  roomName: {
    flex: 1,
    color: colors.ink,
    fontSize: 17,
    fontWeight: "700",
  },
  time: {
    color: colors.muted,
    fontSize: 13,
  },
  meta: {
    color: colors.muted,
    fontSize: 14,
  },
  note: {
    color: colors.ink,
    fontSize: 14,
    lineHeight: 20,
  },
  syncLabel: {
    color: colors.warning,
    fontSize: 13,
    fontWeight: "700",
  },
  syncFailed: {
    color: colors.danger,
  },
  photo: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: authColors.page,
  },
  photoMissing: {
    alignItems: "center",
    justifyContent: "center",
    padding: 6,
  },
  photoMissingText: {
    color: colors.muted,
    fontSize: 11,
    textAlign: "center",
  },
  loading: {
    paddingHorizontal: 20,
    paddingTop: 18,
  },
  banner: {
    marginHorizontal: 20,
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    backgroundColor: authColors.dangerSoft,
    borderWidth: 1,
    borderColor: authColors.dangerBorder,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  bannerText: {
    flex: 1,
    color: colors.danger,
    fontSize: 14,
  },
  bannerAction: {
    color: authColors.blue,
    fontWeight: "700",
  },
  errorBlock: {
    marginTop: 8,
  },
});
