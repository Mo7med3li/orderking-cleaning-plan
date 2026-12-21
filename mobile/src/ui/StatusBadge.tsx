import { StyleSheet, Text, View } from "react-native";
import type { RoomStatus } from "../api/rooms.api";
import { authColors, colors } from "../theme/tokens";

const labels: Record<RoomStatus, string> = {
  due: "Due",
  done: "Done",
  overdue: "Overdue",
};

export function StatusBadge({ status }: { status: RoomStatus }) {
  return (
    <View
      style={[styles.badge, badgeStyles[status]]}
      accessibilityRole="text"
      accessibilityLabel={`Status: ${labels[status]}`}
    >
      <View style={[styles.dot, dotStyles[status]]} />
      <Text style={[styles.label, labelStyles[status]]}>{labels[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
  },
});

const badgeStyles = StyleSheet.create({
  due: { backgroundColor: authColors.blueSoft, borderColor: "#bfdbfe" },
  done: { backgroundColor: authColors.successSoft, borderColor: authColors.successBorder },
  overdue: { backgroundColor: authColors.dangerSoft, borderColor: authColors.dangerBorder },
});

const dotStyles = StyleSheet.create({
  due: { backgroundColor: authColors.blue },
  done: { backgroundColor: colors.success },
  overdue: { backgroundColor: colors.danger },
});

const labelStyles = StyleSheet.create({
  due: { color: authColors.blue },
  done: { color: colors.success },
  overdue: { color: colors.danger },
});
