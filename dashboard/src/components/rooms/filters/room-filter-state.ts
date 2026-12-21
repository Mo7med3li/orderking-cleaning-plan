import type { RoomStatus } from "@/apis/rooms.api";

export type RoomFilters = {
  search: string;
  floor: string;
  status: RoomStatus | "all";
  active: "all" | "active" | "inactive";
};

export const emptyRoomFilters: RoomFilters = {
  search: "",
  floor: "all",
  status: "all",
  active: "all",
};

export function hasRoomFilters(filters: RoomFilters) {
  return (
    filters.search.trim() !== "" || filters.floor !== "all" || filters.status !== "all" || filters.active !== "all"
  );
}
