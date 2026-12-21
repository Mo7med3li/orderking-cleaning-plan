import { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { RoomStatus, RoomWithStatus } from "../api/rooms.api";
import { useMyRooms } from "../hooks/use-my-rooms";
import { authColors, colors } from "../theme/tokens";
import { RoomCardSkeleton } from "../ui/Skeleton";
import { StateMessage } from "../ui/StateMessage";
import { StatusBadge } from "../ui/StatusBadge";

type StatusFilter = RoomStatus | "all";
type FloorFilter = number | "all";

const statusFilters: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "due", label: "Due" },
  { value: "done", label: "Done" },
  { value: "overdue", label: "Overdue" },
];

function formatTime(value: string): string {
  return value.slice(0, 5);
}

function todaysWindows(room: RoomWithStatus): string {
  const windows = room.schedules
    .filter((schedule) => schedule.status !== null)
    .map((schedule) => `${formatTime(schedule.start_time)} – ${formatTime(schedule.end_time)}`);
  return windows.join(", ");
}

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

function RoomCard({ room }: { room: RoomWithStatus }) {
  const windows = todaysWindows(room);
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Text style={styles.roomName} numberOfLines={2}>
          {room.name}
        </Text>
        <StatusBadge status={room.status} />
      </View>
      <Text style={styles.meta}>Floor {room.floor}</Text>
      {windows ? <Text style={styles.meta}>Time {windows}</Text> : null}
    </View>
  );
}

export function RoomsScreen() {
  const insets = useSafeAreaInsets();
  const { rooms, hasLoaded, isLoading, isRefreshing, error, refresh, retry } = useMyRooms();
  const [search, setSearch] = useState("");
  const [floor, setFloor] = useState<FloorFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");

  const floors = useMemo(
    () => [...new Set(rooms.map((room) => room.floor))].sort((a, b) => a - b),
    [rooms],
  );

  const counts = useMemo(
    () => ({
      due: rooms.filter((room) => room.status === "due").length,
      done: rooms.filter((room) => room.status === "done").length,
      overdue: rooms.filter((room) => room.status === "overdue").length,
    }),
    [rooms],
  );

  const visibleRooms = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rooms.filter((room) => {
      if (query && !room.name.toLowerCase().includes(query)) return false;
      if (floor !== "all" && room.floor !== floor) return false;
      if (status !== "all" && room.status !== status) return false;
      return true;
    });
  }, [rooms, search, floor, status]);

  const filtersActive = search.trim() !== "" || floor !== "all" || status !== "all";

  function clearFilters() {
    setSearch("");
    setFloor("all");
    setStatus("all");
  }

  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const header = (
    <View>
      <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
        <Text style={styles.eyebrow}>Cleaning Plan</Text>
        <Text style={styles.title}>Today's rooms</Text>
        <Text style={styles.date}>{today}</Text>
        <View style={styles.counts}>
          <View style={styles.countBox}>
            <Text style={styles.countValue}>{hasLoaded ? counts.due : "–"}</Text>
            <Text style={styles.countLabel}>Due</Text>
          </View>
          <View style={styles.countBox}>
            <Text style={styles.countValue}>{hasLoaded ? counts.done : "–"}</Text>
            <Text style={styles.countLabel}>Done</Text>
          </View>
          <View style={styles.countBox}>
            <Text style={[styles.countValue, styles.countOverdue]}>{hasLoaded ? counts.overdue : "–"}</Text>
            <Text style={styles.countLabel}>Overdue</Text>
          </View>
        </View>
      </View>

      <View style={styles.controls}>
        <TextInput
          style={styles.search}
          value={search}
          onChangeText={setSearch}
          placeholder="Search rooms"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search rooms"
          clearButtonMode="while-editing"
        />

        <Text style={styles.filterLabel}>Floor</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label="All" selected={floor === "all"} onPress={() => setFloor("all")} />
          {floors.map((value) => (
            <Chip
              key={value}
              label={`Floor ${value}`}
              selected={floor === value}
              onPress={() => setFloor(value)}
            />
          ))}
        </ScrollView>

        <Text style={styles.filterLabel}>Status</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {statusFilters.map((item) => (
            <Chip
              key={item.value}
              label={item.label}
              selected={status === item.value}
              onPress={() => setStatus(item.value)}
            />
          ))}
        </ScrollView>

        {error && hasLoaded ? (
          <View style={styles.banner} accessibilityRole="alert" accessibilityLiveRegion="polite">
            <Text style={styles.bannerText}>{error}</Text>
            <Pressable onPress={() => void retry()} accessibilityRole="button" hitSlop={8}>
              <Text style={styles.bannerAction}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {hasLoaded && rooms.length > 0 ? (
          <Text style={styles.resultCount}>
            {visibleRooms.length} of {rooms.length} {rooms.length === 1 ? "room" : "rooms"}
          </Text>
        ) : null}
      </View>
    </View>
  );

  function renderEmpty() {
    if (isLoading && !hasLoaded) {
      return (
        <View accessibilityLabel="Loading today's rooms">
          <RoomCardSkeleton />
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
          title="Could not load rooms"
          message={error}
          actionLabel="Retry"
          onAction={() => void retry()}
        />
      );
    }

    if (rooms.length === 0) {
      return (
        <StateMessage
          title="No rooms scheduled for today"
          message="Rooms assigned to you for today will appear here."
          actionLabel="Refresh"
          onAction={() => void refresh()}
        />
      );
    }

    return (
      <StateMessage
        title="No rooms match your filters"
        message="Try a different name, floor, or status."
        actionLabel="Clear filters"
        onAction={clearFilters}
      />
    );
  }

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 24 }]}
      data={isLoading && !hasLoaded ? [] : visibleRooms}
      keyExtractor={(room) => room.id}
      renderItem={({ item }) => <RoomCard room={item} />}
      ListHeaderComponent={header}
      ListEmptyComponent={renderEmpty()}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => void refresh()}
          tintColor={authColors.blue}
          colors={[authColors.blue]}
        />
      }
      extraData={filtersActive}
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
  date: {
    marginTop: 4,
    color: authColors.headerText,
    fontSize: 14,
  },
  counts: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  countBox: {
    flex: 1,
    backgroundColor: authColors.navySoft,
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: "center",
  },
  countValue: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "800",
  },
  countOverdue: {
    color: "#fca5a5",
  },
  countLabel: {
    marginTop: 2,
    color: authColors.headerText,
    fontSize: 12,
    fontWeight: "600",
  },
  controls: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  search: {
    borderWidth: 1,
    borderColor: authColors.fieldBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.surfaceRaised,
  },
  filterLabel: {
    marginTop: 14,
    marginBottom: 8,
    fontSize: 12,
    fontWeight: "700",
    color: colors.muted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  chips: {
    gap: 8,
    paddingRight: 8,
  },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: authColors.fieldBorder,
    backgroundColor: colors.surfaceRaised,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipSelected: {
    backgroundColor: authColors.blue,
    borderColor: authColors.blue,
  },
  chipText: {
    color: authColors.navy,
    fontSize: 14,
    fontWeight: "600",
  },
  chipTextSelected: {
    color: "#ffffff",
  },
  banner: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    borderWidth: 1,
    borderColor: authColors.dangerBorder,
    backgroundColor: authColors.dangerSoft,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  bannerText: {
    flex: 1,
    color: colors.danger,
    fontSize: 14,
  },
  bannerAction: {
    color: colors.danger,
    fontWeight: "700",
    fontSize: 14,
  },
  resultCount: {
    marginTop: 16,
    marginBottom: 10,
    color: colors.muted,
    fontSize: 13,
  },
  card: {
    marginHorizontal: 20,
    marginBottom: 12,
    backgroundColor: colors.surfaceRaised,
    borderRadius: 16,
    padding: 16,
    gap: 6,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  roomName: {
    flex: 1,
    fontSize: 17,
    fontWeight: "700",
    color: colors.ink,
  },
  meta: {
    fontSize: 14,
    color: colors.muted,
  },
});
