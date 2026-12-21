import { useState } from "react";
import { toast } from "sonner";
import type { Room } from "@/apis/rooms.api";
import { Button } from "@/components/button";
import { Modal } from "@/components/modal";
import { RoomForm } from "@/components/rooms/forms/room-form";
import type { RoomFormValues } from "@/components/rooms/schema/room-form.schema";
import { useCreateRoom, useUpdateRoom } from "@/hooks/use-rooms";
import { apiErrorMessage } from "@/lib/api-error";

const FORM_ID = "room-form";

export function RoomFormModal({
  open,
  onOpenChange,
  room,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  room: Room | null;
}) {
  const createRoom = useCreateRoom();
  const updateRoom = useUpdateRoom();
  const [formError, setFormError] = useState<string | null>(null);
  const busy = createRoom.isPending || updateRoom.isPending;

  async function handleSubmit(values: RoomFormValues) {
    setFormError(null);
    try {
      const floor = Number(values.floor);
      if (room) {
        await updateRoom.mutateAsync({
          id: room.id,
          payload: { name: values.name, floor, is_active: values.is_active },
        });
        toast.success(`Saved ${values.name}.`);
      } else {
        const created = await createRoom.mutateAsync({ name: values.name, floor });
        toast.success(`Created ${created.name} with a new QR code.`);
      }
      onOpenChange(false);
    } catch (error) {
      setFormError(apiErrorMessage(error));
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={room ? "Edit room" : "Add room"}
      description={room ? `Update ${room.name}.` : "A unique QR code is created for the new room."}
      size="sm"
      busy={busy}
      footer={
        <>
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form={FORM_ID} loading={busy}>
            {room ? "Save changes" : "Create room"}
          </Button>
        </>
      }
    >
      {open ? (
        <RoomForm
          formId={FORM_ID}
          showActive={Boolean(room)}
          formError={formError}
          initialValues={{
            name: room?.name ?? "",
            floor: room ? String(room.floor) : "",
            is_active: room?.is_active ?? true,
          }}
          onSubmit={handleSubmit}
        />
      ) : null}
    </Modal>
  );
}
