import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Skeleton } from "@/components/skeleton";
import { cn } from "@/lib/utils";

/** Draws a QR image whose content is the room's QR token, which the mobile scanner reads. */
export function QrCodeImage({
  token,
  label,
  size = 220,
  className,
  onError,
}: {
  token: string;
  label: string;
  size?: number;
  className?: string;
  onError?: (failed: boolean) => void;
}) {
  const [result, setResult] = useState<{ key: string; image: string | null; failed: boolean } | null>(null);
  const key = `${token}:${size}`;
  const current = result?.key === key ? result : null;
  const image = current?.image ?? null;
  const failed = current?.failed ?? false;

  useEffect(() => {
    let cancelled = false;

    QRCode.toDataURL(token, {
      width: size * 2,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#0b1f3a", light: "#ffffff" },
    })
      .then((url) => {
        if (cancelled) return;
        setResult({ key, image: url, failed: false });
        onError?.(false);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        console.warn("Could not create the QR code.", error);
        setResult({ key, image: null, failed: true });
        onError?.(true);
      });

    return () => {
      cancelled = true;
    };
    // onError is intentionally excluded so a new callback does not redraw the code.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, size, key]);

  if (failed) {
    return (
      <div
        role="alert"
        className={cn("flex items-center justify-center rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-800", className)}
        style={{ width: size, height: size }}
      >
        Could not create the QR code
      </div>
    );
  }

  if (!image) {
    return <Skeleton className={cn("rounded-xl", className)} style={{ width: size, height: size }} />;
  }

  return (
    <img
      src={image}
      alt={`QR code for ${label}`}
      width={size}
      height={size}
      className={cn("rounded-xl border border-border bg-white", className)}
      data-qr-token={token}
    />
  );
}
