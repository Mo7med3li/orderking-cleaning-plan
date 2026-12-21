import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createRoomApi,
  listRoomsApi,
  updateRoomApi,
  type CreateRoomPayload,
  type UpdateRoomPayload,
} from "@/apis/rooms.api";
import { overviewQueryKey } from "@/hooks/use-overview";
import { logApiFailure } from "@/lib/api-error";

export const roomsQueryKey = ["rooms"] as const;

export function useRooms() {
  return useQuery({
    queryKey: roomsQueryKey,
    queryFn: async () => {
      try {
        return await listRoomsApi();
      } catch (error) {
        logApiFailure("Could not load rooms.", error);
        throw error;
      }
    },
  });
}

function useRefreshRooms() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: roomsQueryKey }),
      queryClient.invalidateQueries({ queryKey: overviewQueryKey }),
    ]);
}

export function useCreateRoom() {
  const refresh = useRefreshRooms();
  return useMutation({
    mutationFn: (payload: CreateRoomPayload) => createRoomApi(payload),
    onSuccess: () => refresh(),
    onError: (error) => logApiFailure("Could not create room.", error),
  });
}

export function useUpdateRoom() {
  const refresh = useRefreshRooms();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateRoomPayload }) => updateRoomApi(id, payload),
    onSuccess: () => refresh(),
    onError: (error) => logApiFailure("Could not update room.", error),
  });
}
