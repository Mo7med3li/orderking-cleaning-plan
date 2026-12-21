import { useCallback, useMemo, useState } from "react";
import { AlertCircle, DoorOpen, Plus, Printer, SearchX } from "lucide-react";
import { toast } from "sonner";
import type { Room } from "@/apis/rooms.api";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { ConfirmModal } from "@/components/modal";
import { PageHeader } from "@/components/page-header";
import {
  emptyRoomFilters,
  hasRoomFilters,
  type RoomFilters,
} from "@/components/rooms/filters/room-filter-state";
import { RoomsFilters } from "@/components/rooms/filters/rooms-filters";
import { QrDialog } from "@/components/rooms/qr/qr-dialog";
import { printQrCodes } from "@/components/rooms/qr/print-qr-codes";
import { PrintSheet } from "@/components/rooms/qr/print-sheet";
import { RoomFormModal } from "@/components/rooms/modals/room-form-modal";
import { SchedulesModal } from "@/components/rooms/modals/schedules-modal";
import { RoomsSkeleton } from "@/components/rooms/skeletons/rooms-skeleton";
import { RoomsTable } from "@/components/rooms/tables/rooms-table";
import { useRooms, useUpdateRoom } from "@/hooks/use-rooms";
import { useStaff } from "@/hooks/use-staff";
import { apiErrorMessage } from "@/lib/api-error";

export function RoomsPage() {
  const roomsQuery = useRooms();
  const staffQuery = useStaff();
  const updateRoom = useUpdateRoom();

  const [filters, setFilters] = useState<RoomFilters>(emptyRoomFilters);
  const [roomForm, setRoomForm] = useState<{ open: boolean; room: Room | null }>({ open: false, room: null });
  const [scheduleRoomId, setScheduleRoomId] = useState<string | null>(null);
  const [qrRoomId, setQrRoomId] = useState<string | null>(null);
  const [toggleRoom, setToggleRoom] = useState<Room | null>(null);
  const [toggleError, setToggleError] = useState<string | null>(null);
  const [printingAll, setPrintingAll] = useState(false);

  const rooms = useMemo(() => roomsQuery.data ?? [], [roomsQuery.data]);
  const floors = useMemo(() => [...new Set(rooms.map((room) => room.floor))].sort((a, b) => a - b), [rooms]);
  const activeRooms = useMemo(() => rooms.filter((room) => room.is_active), [rooms]);

  const filteredRooms = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return rooms.filter((room) => {
      if (search && !room.name.toLowerCase().includes(search)) return false;
      if (filters.floor !== "all" && String(room.floor) !== filters.floor) return false;
      if (filters.status !== "all" && room.status !== filters.status) return false;
      if (filters.active === "active" && !room.is_active) return false;
      if (filters.active === "inactive" && room.is_active) return false;
      return true;
    });
  }, [rooms, filters]);

  const scheduleRoom = rooms.find((room) => room.id === scheduleRoomId) ?? null;
  const qrRoom = rooms.find((room) => room.id === qrRoomId) ?? null;

  const openEdit = useCallback((room: Room) => setRoomForm({ open: true, room }), []);
  const openSchedules = useCallback((room: Room) => setScheduleRoomId(room.id), []);
  const openQr = useCallback((room: Room) => setQrRoomId(room.id), []);
  const openToggle = useCallback((room: Room) => {
    setToggleError(null);
    setToggleRoom(room);
  }, []);

  async function confirmToggle() {
    if (!toggleRoom) return;
    const nextActive = !toggleRoom.is_active;
    try {
      await updateRoom.mutateAsync({ id: toggleRoom.id, payload: { is_active: nextActive } });
      toast.success(`${toggleRoom.name} is now ${nextActive ? "active" : "inactive"}.`);
      setToggleRoom(null);
    } catch (error) {
      setToggleError(apiErrorMessage(error));
    }
  }

  function printAll() {
    setPrintingAll(true);
    printQrCodes();
    const finish = () => {
      setPrintingAll(false);
      window.removeEventListener("afterprint", finish);
    };
    window.addEventListener("afterprint", finish);
    window.setTimeout(finish, 60000);
  }

  return (
    <section className="space-y-4">
      <PageHeader
        eyebrow="Operations"
        title="Rooms"
        description="Manage rooms, cleaning schedules, staff assignments, and QR codes."
        actions={
          <>
            <Button variant="outline" disabled={activeRooms.length === 0 || printingAll} onClick={printAll}>
              <Printer className="size-4" aria-hidden />
              Print all QR codes
            </Button>
            <Button onClick={() => setRoomForm({ open: true, room: null })}>
              <Plus className="size-4" aria-hidden />
              Add room
            </Button>
          </>
        }
      />

      {roomsQuery.isPending ? <RoomsSkeleton /> : null}

      {roomsQuery.isError && rooms.length === 0 ? (
        <EmptyState
          icon={<AlertCircle className="size-6" />}
          title="Could not load rooms"
          description="The rooms request failed. Retry, or check that the API is running."
          action={
            <Button
              loading={roomsQuery.isFetching}
              onClick={() => {
                void roomsQuery.refetch();
              }}
            >
              Retry
            </Button>
          }
        />
      ) : null}

      {roomsQuery.data ? (
        rooms.length === 0 ? (
          <EmptyState
            icon={<DoorOpen className="size-6" />}
            title="No rooms yet"
            description="Add a room to create its QR code and cleaning schedule."
            action={
              <Button onClick={() => setRoomForm({ open: true, room: null })}>
                <Plus className="size-4" aria-hidden />
                Add room
              </Button>
            }
          />
        ) : (
          <>
            {roomsQuery.isError ? (
              <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-950">
                <span>Could not refresh rooms. The list below is from the last successful load.</span>
                <Button variant="outline" size="sm" onClick={() => void roomsQuery.refetch()}>
                  Retry
                </Button>
              </div>
            ) : null}
            <RoomsFilters filters={filters} floors={floors} onChange={setFilters} />
            <p className="text-sm text-muted-foreground">
              Showing {filteredRooms.length} of {rooms.length} rooms
            </p>
            {filteredRooms.length === 0 ? (
              <EmptyState
                icon={<SearchX className="size-6" />}
                title="No rooms match these filters"
                description="Clear a filter to see more rooms."
                action={
                  hasRoomFilters(filters) ? (
                    <Button variant="outline" onClick={() => setFilters(emptyRoomFilters)}>
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <RoomsTable
                rooms={filteredRooms}
                staff={staffQuery.data ?? []}
                onEdit={openEdit}
                onSchedules={openSchedules}
                onQr={openQr}
                onToggleActive={openToggle}
              />
            )}
          </>
        )
      ) : null}

      <RoomFormModal
        open={roomForm.open}
        room={roomForm.room}
        onOpenChange={(open) => setRoomForm((current) => ({ ...current, open }))}
      />
      <SchedulesModal
        open={scheduleRoomId !== null}
        room={scheduleRoom}
        onOpenChange={(open) => {
          if (!open) setScheduleRoomId(null);
        }}
      />
      <QrDialog
        open={qrRoomId !== null}
        room={qrRoom}
        onOpenChange={(open) => {
          if (!open) setQrRoomId(null);
        }}
      />
      <ConfirmModal
        open={toggleRoom !== null}
        onOpenChange={(open) => {
          if (!open) setToggleRoom(null);
        }}
        title={toggleRoom?.is_active ? "Deactivate room?" : "Activate room?"}
        confirmLabel={toggleRoom?.is_active ? "Deactivate" : "Activate"}
        danger={Boolean(toggleRoom?.is_active)}
        loading={updateRoom.isPending}
        error={toggleError}
        onConfirm={() => {
          void confirmToggle();
        }}
      >
        {toggleRoom?.is_active
          ? `${toggleRoom.name} will be marked inactive. Its QR code and schedules stay saved, and it can be activated again.`
          : `${toggleRoom?.name ?? "This room"} will be marked active again.`}
      </ConfirmModal>

      {printingAll ? <PrintSheet rooms={activeRooms} /> : null}
    </section>
  );
}
