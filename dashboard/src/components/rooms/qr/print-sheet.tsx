import { createPortal } from "react-dom";
import type { Room } from "@/apis/rooms.api";
import { QrCodeImage } from "@/components/rooms/qr/qr-code-image";

/** QR codes prepared for printing. Hidden on screen and shown only while printing. */
export function PrintSheet({ rooms }: { rooms: Room[] }) {
  return createPortal(
    <div className="print-sheet" aria-hidden>
      <h1 className="print-sheet-title">OrderKing Cleaning Plan · Room QR codes</h1>
      <div className="print-grid">
        {rooms.map((room) => (
          <div key={`${room.id}-${room.qr_token}`} className="print-card">
            <QrCodeImage token={room.qr_token} label={room.name} size={220} />
            <p className="print-room-name">{room.name}</p>
            <p className="print-room-floor">Floor {room.floor}</p>
          </div>
        ))}
      </div>
    </div>,
    document.body,
  );
}