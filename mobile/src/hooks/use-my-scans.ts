import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { listMyScansApi } from "../api/scans.api";
import { ApiError } from "../api/client";
import { useAuth } from "../context/auth-context";

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "Could not load your scan history. Try again.";
}

export function useMyScans() {
  const { token } = useAuth();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const hasFocused = useRef(false);

  const query = useQuery({
    // The token is part of the key so a different signed-in user never sees the previous user's cached scans.
    queryKey: ["my-scans", token],
    queryFn: async () => {
      try {
        const result = await listMyScansApi(token as string);
        return Array.isArray(result) ? result : [];
      } catch (err) {
        const status = err instanceof ApiError ? err.status : 0;
        console.warn(`Could not load scan history (status ${status})`, err);
        throw err;
      }
    },
    enabled: Boolean(token),
  });

  const { refetch } = query;

  // Reload when the History tab is shown again. The first focus is skipped because useQuery already loads then.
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
    scans: query.data ?? [],
    hasLoaded: query.data !== undefined,
    isLoading: query.isPending,
    isRefreshing,
    error,
    refresh,
    retry,
  };
}
