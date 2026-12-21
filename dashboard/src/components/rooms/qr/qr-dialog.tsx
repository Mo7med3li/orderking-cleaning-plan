import { useState } from "react";
import { Printer, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import type { Room } from "@/apis/rooms.api";
import { Button } from "@/components/button";
import { ConfirmModal, Modal } from "@/components/modal";
import { printQrCodes } from "@/components/rooms/qr/print-qr-codes";
import { PrintSheet } from "@/components/rooms/qr/print-sheet";
import { QrCodeImage } from "@/components/rooms/qr/qr-code-image";
import { useUpdateRoom } from "@/hooks/use-rooms";
import { apiErrorMessage } from "@/lib/api-error";

export function QrDialog({
  open,
  onOpenChange,
  room,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  room: Room | null;
}) {
  const updateRoom = useUpdateRoom();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [qrFailed, setQrFailed] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [regenerated, setRegenerated] = useState<{ roomId: string; previous: string; token: string } | null>(null);
  const token =
    room &&
    regenerated?.roomId === room.id &&
    (regenerated.previous === room.qr_token || regenerated.token === room.qr_token)
      ? regenerated.token
      : room?.qr_token ?? "";

  async function regenerate() {
    if (!room) return;
    setConfirmError(null);
    try {
      const updated = await updateRoom.mutateAsync({ id: room.id, payload: { regenerate_qr: true } });
      setRegenerated({ roomId: room.id, previous: room.qr_token, token: updated.qr_token });
      setConfirmOpen(false);
      toast.success(`New QR code created for ${room.name}.`);
    } catch (error) {
      setConfirmError(apiErrorMessage(error, "Could not regenerate the QR code. Try again."));
    }
  }

  function print() {
    setPrinting(true);
    printQrCodes();
    // Keep the print sheet mounted until printing finishes, so the preview does not lose the code.
    const finish = () => {
      setPrinting(false);
      window.removeEventListener("afterprint", finish);
    };
    window.addEventListener("afterprint", finish);
    window.setTimeout(finish, 60000);
  }

  const printableRoom = room ? { ...room, qr_token: token } : null;

  return (
    <>
      <Modal
        open={open}
        onOpenChange={onOpenChange}
        title={`QR code for ${room?.name ?? "room"}`}
        description="Staff scan this code in the mobile app to record a cleaning."
        size="sm"
        busy={updateRoom.isPending}
        footer={
          <>
            <Button variant="outline" disabled={updateRoom.isPending} onClick={() => setConfirmOpen(true)}>
              <RefreshCw className="size-4" aria-hidden />
              Regenerate
            </Button>
            <Button disabled={qrFailed || !token} loading={printing} onClick={print}>
              <Printer className="size-4" aria-hidden />
              Print
            </Button>
          </>
        }
      >
        {room && token ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-background p-5 text-center">
            <QrCodeImage token={token} label={room.name} size={240} onError={setQrFailed} />
            <div>
              <p className="text-lg font-bold text-navy">{room.name}</p>
              <p className="text-sm text-muted-foreground">Floor {room.floor}</p>
            </div>
            <p className="max-w-full break-all rounded-lg bg-white px-3 py-1.5 font-mono text-xs text-muted-foreground">
              {token}
            </p>
            {!room.is_active ? (
              <p className="text-xs font-medium text-red-700">This room is inactive.</p>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <ConfirmModal
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Regenerate QR code?"
        confirmLabel="Regenerate"
        loading={updateRoom.isPending}
        error={confirmError}
        onConfirm={() => {
          void regenerate();
        }}
      >
        Previously printed codes for {room?.name ?? "this room"} will stop working. Print the new code and replace
        the old one in the room.
      </ConfirmModal>

      {printing && printableRoom ? <PrintSheet rooms={[printableRoom]} /> : null}
    </>
  );
}
