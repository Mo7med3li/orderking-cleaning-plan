import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { listMyRoomsApi } from "../api/rooms.api";
import type { ChecklistItem, Scan } from "../api/scans.api";
import { useAuth } from "../context/auth-context";
import { todaysRooms } from "../hooks/use-my-rooms";
import { authColors, colors } from "../theme/tokens";
import { AppButton } from "../ui/AppButton";
import { FormMessage } from "../ui/AuthShell";

export type PhotoStatus = "none" | "uploaded" | "failed" | "pending";

type Props = {
  scan: Scan | null;
  /** Used to show the room when the scan is waiting on the device and has no server response yet. */
  qrToken?: string;
  scannedAt?: string;
  note?: string | null;
  pendingSync?: boolean;
  syncFailure?: string | null;
  checklist: ChecklistItem[];
  photoStatus: PhotoStatus;
  photoError: string | null;
  photoRetrying: boolean;
  onRetryPhoto: () => void;
  onScanAnother: () => void;
  onViewRooms: () => void;
};

export function ScanConfirmScreen({
  scan,
  qrToken,
  scannedAt: pendingScannedAt,
  note: pendingNote,
  pendingSync = false,
  syncFailure = null,
  checklist,
  photoStatus,
  photoError,
  photoRetrying,
  onRetryPhoto,
  onScanAnother,
  onViewRooms,
}: Props) {
  const insets = useSafeAreaInsets();
  const { token } = useAuth();

  const roomsQuery = useQuery({
    queryKey: ["my-rooms", token],
    queryFn: async () => todaysRooms(await listMyRoomsApi(token as string)),
    enabled: Boolean(token),
  });
  const room = scan
    ? roomsQuery.data?.find((item) => item.id === scan.room_id)
    : roomsQuery.data?.find((item) => item.qr_token === qrToken);
  const note = scan ? scan.note : pendingNote;
  const doneCount = checklist.filter((item) => item.done).length;
  const scannedAt = new Date(scan?.scanned_at ?? pendingScannedAt ?? Date.now()).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
    >
      <View style={[styles.header, { paddingTop: insets.top + 24 }]}>
        <View
          style={[
            styles.checkCircle,
            pendingSync && styles.pendingCircle,
            pendingSync && syncFailure ? styles.failedCircle : null,
          ]}
        >
          <Text style={styles.checkMark}>{pendingSync ? (syncFailure ? "!" : "…") : "✓"}</Text>
        </View>
        <Text style={styles.title}>
          {pendingSync ? (syncFailure ? "Sync failed" : "Pending sync") : "Cleaning recorded"}
        </Text>
        <Text style={styles.subtitle}>
          {pendingSync
            ? syncFailure
              ? `The server did not accept this scan: ${syncFailure} You can retry or remove it from the Scan screen.`
              : "The scan is saved on this device and will sync automatically when the connection returns."
            : "The scan is saved as proof of this cleaning."}
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.label}>Room</Text>
          <Text style={styles.value}>{room ? room.name : "Scanned room"}</Text>
        </View>
        {room ? (
          <View style={styles.row}>
            <Text style={styles.label}>Floor</Text>
            <Text style={styles.value}>Floor {room.floor}</Text>
          </View>
        ) : null}
        <View style={styles.row}>
          <Text style={styles.label}>Scanned at</Text>
          <Text style={styles.value}>{scannedAt}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Checklist</Text>
          <Text style={styles.value}>
            {doneCount} of {checklist.length} done
          </Text>
        </View>
        {note ? (
          <View style={styles.noteBlock}>
            <Text style={styles.label}>Note</Text>
            <Text style={styles.note}>{note}</Text>
          </View>
        ) : null}
        <View style={styles.row}>
          <Text style={styles.label}>Photo</Text>
          <Text style={styles.value}>
            {photoStatus === "uploaded"
              ? "Uploaded"
              : photoStatus === "failed"
                ? "Not uploaded"
                : photoStatus === "pending"
                  ? "Pending sync"
                  : "No photo"}
          </Text>
        </View>
      </View>

      {checklist.length > 0 ? (
        <View style={styles.card}>
          {checklist.map((item) => (
            <View key={item.item} style={styles.checkRow}>
              <Text style={[styles.checkIcon, item.done ? styles.checkDone : styles.checkOpen]}>
                {item.done ? "✓" : "○"}
              </Text>
              <Text style={styles.checkLabel}>{item.item}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {photoStatus === "failed" ? (
        <View style={styles.photoError}>
          <FormMessage
            kind="error"
            message={`The scan was saved, but the photo was not uploaded.${photoError ? ` ${photoError}` : ""}`}
          />
          <AppButton
            label="Retry photo"
            variant="secondary"
            onPress={onRetryPhoto}
            loading={photoRetrying}
            disabled={photoRetrying}
          />
        </View>
      ) : null}

      <View style={styles.actions}>
        <AppButton label="Scan another room" onPress={onScanAnother} />
        <AppButton label="View today's rooms" variant="secondary" onPress={onViewRooms} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: authColors.page,
  },
  content: {
    flexGrow: 1,
  },
  header: {
    backgroundColor: authColors.navy,
    alignItems: "center",
    paddingHorizontal: 24,
    paddingBottom: 48,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  checkCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.success,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  pendingCircle: {
    backgroundColor: colors.warning,
  },
  failedCircle: {
    backgroundColor: colors.danger,
  },
  checkMark: {
    color: "#ffffff",
    fontSize: 32,
    fontWeight: "800",
  },
  title: {
    color: "#ffffff",
    fontSize: 26,
    fontWeight: "800",
  },
  subtitle: {
    marginTop: 6,
    color: authColors.headerText,
    fontSize: 14,
    textAlign: "center",
  },
  card: {
    marginHorizontal: 20,
    marginTop: 16,
    backgroundColor: colors.surfaceRaised,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  label: {
    color: colors.muted,
    fontSize: 14,
  },
  value: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: "700",
    flexShrink: 1,
    textAlign: "right",
  },
  noteBlock: {
    gap: 4,
  },
  note: {
    color: colors.ink,
    fontSize: 15,
  },
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  checkIcon: {
    fontSize: 18,
    width: 22,
    fontWeight: "700",
  },
  checkDone: {
    color: colors.success,
  },
  checkOpen: {
    color: colors.muted,
  },
  checkLabel: {
    color: colors.ink,
    fontSize: 15,
  },
  photoError: {
    marginHorizontal: 20,
    marginTop: 16,
    gap: 4,
  },
  actions: {
    marginHorizontal: 20,
    marginTop: 20,
    gap: 12,
  },
});
