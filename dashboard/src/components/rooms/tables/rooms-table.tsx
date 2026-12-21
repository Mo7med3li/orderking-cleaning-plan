import { useMemo } from "react";
import { CalendarClock, Pencil, Power, QrCode } from "lucide-react";
import type { Room, RoomStatus } from "@/apis/rooms.api";
import type { StaffMember } from "@/apis/staff.api";
import { Badge, type BadgeTone } from "@/components/badge";
import { Button } from "@/components/button";
import { DataTable, type DataTableColumnDef } from "@/components/data-table";
import { formatDays, formatTime } from "@/components/rooms/schema/schedule-form.schema";

const statusTone: Record<RoomStatus, BadgeTone> = {
  due: "brand",
  done: "success",
  overdue: "error",
};

const statusLabel: Record<RoomStatus, string> = {
  due: "Due",
  done: "Done",
  overdue: "Overdue",
};

export function RoomsTable({
  rooms,
  staff,
  onEdit,
  onSchedules,
  onQr,
  onToggleActive,
}: {
  rooms: Room[];
  staff: StaffMember[];
  onEdit: (room: Room) => void;
  onSchedules: (room: Room) => void;
  onQr: (room: Room) => void;
  onToggleActive: (room: Room) => void;
}) {
  const columns = useMemo<DataTableColumnDef<Room>[]>(() => {
    const staffNames = new Map(staff.map((member) => [member.id, member.name]));
    return [
      {
        accessorKey: "name",
        header: "Room",
        cell: ({ row }) => <span className="font-semibold text-navy">{row.original.name}</span>,
      },
      { accessorKey: "floor", header: "Floor" },
      {
        accessorKey: "status",
        header: "Status today",
        cell: ({ row }) => (
          <Badge tone={statusTone[row.original.status]} dot>
            {statusLabel[row.original.status]}
          </Badge>
        ),
      },
      {
        id: "active",
        accessorFn: (room) => (room.is_active ? 1 : 0),
        header: "State",
        cell: ({ row }) => (
          <Badge tone={row.original.is_active ? "success" : "error"}>
            {row.original.is_active ? "Active" : "Inactive"}
          </Badge>
        ),
      },
      {
        id: "schedules",
        header: "Schedules",
        enableSorting: false,
        cell: ({ row }) => {
          const active = row.original.schedules.filter((schedule) => schedule.is_active);
          if (active.length === 0) {
            return <span className="text-muted-foreground">No active schedule</span>;
          }
          return (
            <div className="flex flex-col gap-0.5">
              {active.map((schedule) => (
                <span key={schedule.id} className="tabular-nums">
                  {formatTime(schedule.start_time)}–{formatTime(schedule.end_time)}
                  <span className="text-muted-foreground"> · {formatDays(schedule.days_of_week)}</span>
                </span>
              ))}
            </div>
          );
        },
      },
      {
        id: "staff",
        header: "Assigned staff",
        enableSorting: false,
        cell: ({ row }) => {
          const ids = [
            ...new Set(
              row.original.schedules
                .filter((schedule) => schedule.is_active && schedule.staff_id)
                .map((schedule) => schedule.staff_id as string),
            ),
          ];
          if (ids.length === 0) return <span className="text-muted-foreground">Unassigned</span>;
          return ids.map((id) => staffNames.get(id) ?? "Assigned staff").join(", ");
        },
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        cell: ({ row }) => {
          const room = row.original;
          return (
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="sm" aria-label={`Schedules for ${room.name}`} title="Schedules" onClick={() => onSchedules(room)}>
                <CalendarClock className="size-4" aria-hidden />
              </Button>
              <Button variant="ghost" size="sm" aria-label={`QR code for ${room.name}`} title="QR code" onClick={() => onQr(room)}>
                <QrCode className="size-4" aria-hidden />
              </Button>
              <Button variant="ghost" size="sm" aria-label={`Edit ${room.name}`} title="Edit" onClick={() => onEdit(room)}>
                <Pencil className="size-4" aria-hidden />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`${room.is_active ? "Deactivate" : "Activate"} ${room.name}`}
                title={room.is_active ? "Deactivate" : "Activate"}
                onClick={() => onToggleActive(room)}
              >
                <Power className={room.is_active ? "size-4 text-destructive" : "size-4 text-emerald-700"} aria-hidden />
              </Button>
            </div>
          );
        },
      },
    ];
  }, [staff, onEdit, onSchedules, onQr, onToggleActive]);

  return (
    <DataTable
      data={rooms}
      columns={columns}
      getRowId={(room) => room.id}
      initialSorting={[
        { id: "floor", desc: false },
        { id: "name", desc: false },
      ]}
    />
  );
}
