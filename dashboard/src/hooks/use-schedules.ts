import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createScheduleApi,
  updateScheduleApi,
  type CreateSchedulePayload,
  type UpdateSchedulePayload,
} from "@/apis/schedules.api";
import { overviewQueryKey } from "@/hooks/use-overview";
import { roomsQueryKey } from "@/hooks/use-rooms";
import { logApiFailure } from "@/lib/api-error";

function useRefreshSchedules() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: roomsQueryKey }),
      queryClient.invalidateQueries({ queryKey: overviewQueryKey }),
    ]);
}

export function useCreateSchedule() {
  const refresh = useRefreshSchedules();
  return useMutation({
    mutationFn: ({ roomId, payload }: { roomId: string; payload: CreateSchedulePayload }) =>
      createScheduleApi(roomId, payload),
    onSuccess: () => refresh(),
    onError: (error) => logApiFailure("Could not create schedule.", error),
  });
}

export function useUpdateSchedule() {
  const refresh = useRefreshSchedules();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateSchedulePayload }) => updateScheduleApi(id, payload),
    onSuccess: () => refresh(),
    onError: (error) => logApiFailure("Could not update schedule.", error),
  });
}
