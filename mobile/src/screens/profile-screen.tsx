import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useAuth } from "../context/auth-context";
import { useScanSync } from "../context/scan-sync-context";
import { authColors, colors } from "../theme/tokens";
import { AppButton } from "../ui/AppButton";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function ProfileScreen() {
  const { user, logout } = useAuth();
  const { pendingCount, failedCount, isOnline, isSyncing, syncNow } = useScanSync();
  const [signingOut, setSigningOut] = useState(false);

  async function onLogout() {
    setSigningOut(true);
    try {
      await logout();
    } finally {
      setSigningOut(false);
    }
  }

  const name = user?.name ?? "Signed in";

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials(name) || "?"}</Text>
        </View>
        <Text style={styles.name}>{name}</Text>
        {user?.email ? <Text style={styles.email}>{user.email}</Text> : null}
      </View>

      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Role</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{user?.role === "admin" ? "Admin" : "Staff"}</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Connection</Text>
          <Text style={[styles.rowValue, !isOnline && styles.offline]}>{isOnline ? "Online" : "Offline"}</Text>
        </View>
        <View style={[styles.row, styles.spacedRow]}>
          <Text style={styles.rowLabel}>Waiting to sync</Text>
          <Text style={styles.rowValue}>{pendingCount}</Text>
        </View>
        <View style={[styles.row, styles.spacedRow]}>
          <Text style={styles.rowLabel}>Failed to sync</Text>
          <Text style={[styles.rowValue, failedCount > 0 && styles.offline]}>{failedCount}</Text>
        </View>
        {pendingCount > 0 && isOnline ? (
          <View style={styles.syncButton}>
            <AppButton
              label={isSyncing ? "Syncing…" : "Sync now"}
              variant="secondary"
              onPress={() => void syncNow()}
              loading={isSyncing}
              disabled={isSyncing}
            />
          </View>
        ) : null}
        {pendingCount > 0 && !isOnline ? (
          <Text style={styles.syncHint}>Waiting scans will sync automatically when the connection returns.</Text>
        ) : null}
      </View>

      <AppButton
        label="Log out"
        variant="secondary"
        onPress={() => void onLogout()}
        loading={signingOut}
        disabled={signingOut}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    gap: 16,
    backgroundColor: authColors.page,
  },
  header: {
    backgroundColor: authColors.navy,
    borderRadius: 20,
    padding: 22,
    alignItems: "center",
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: authColors.blue,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  avatarText: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "800",
  },
  name: {
    fontSize: 22,
    fontWeight: "700",
    color: "#ffffff",
  },
  email: {
    marginTop: 4,
    fontSize: 15,
    color: authColors.headerText,
  },
  card: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowLabel: {
    fontSize: 15,
    color: colors.muted,
  },
  badge: {
    backgroundColor: authColors.blueSoft,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  spacedRow: {
    marginTop: 12,
  },
  rowValue: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.ink,
  },
  offline: {
    color: colors.warning,
  },
  syncButton: {
    marginTop: 14,
  },
  syncHint: {
    marginTop: 12,
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  badgeText: {
    color: authColors.blue,
    fontSize: 13,
    fontWeight: "700",
  },
});
