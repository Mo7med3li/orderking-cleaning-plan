import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { listMyRoomsApi, type RoomWithStatus } from "../api/rooms.api";
import { ApiError } from "../api/client";
import { useAuth } from "../context/auth-context";

/** Active rooms that have at least one schedule applying today. */
export function todaysRooms(rooms: RoomWithStatus[]): RoomWithStatus[] {
  return rooms.filter(
    (room) => room.is_active && room.schedules.some((schedule) => schedule.status !== null),
  );
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "Could not load today's rooms. Try again.";
}

export function useMyRooms() {
  const { token } = useAuth();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const hasFocused = useRef(false);

  const query = useQuery({
    // The token is part of the key so a different signed-in user never sees the previous user's cached rooms.
    queryKey: ["my-rooms", token],
    queryFn: async () => {
      try {
        const result = await listMyRoomsApi(token as string);
        return todaysRooms(Array.isArray(result) ? result : []);
      } catch (err) {
        const status = err instanceof ApiError ? err.status : 0;
        console.warn(`Could not load today's rooms (status ${status})`, err);
        throw err;
      }
    },
    enabled: Boolean(token),
  });

  const { refetch } = query;

  // Reload when the Rooms tab is shown again. The first focus is skipped because useQuery already loads then.
  useFocusEffect(
    useCallback(() => {
      if (!hasFocused.current) {
        hasFocused.current = true;
        return;
      }
      void refetch();
    }, [refetch]),
  );

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  }, [refetch]);

  const retry = useCallback(() => refetch(), [refetch]);

  const status = query.error instanceof ApiError ? query.error.status : 0;
  // A 401 signs the user out through the API client, so login replaces this screen.
  const error = query.error && status !== 401 ? errorMessage(query.error) : null;

  return {
    rooms: query.data ?? [],
    hasLoaded: query.data !== undefined,
    isLoading: query.isPending,
    isRefreshing,
    error,
    refresh,
    retry,
  };
}
