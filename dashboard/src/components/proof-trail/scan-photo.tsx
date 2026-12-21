import { useState } from "react";
import { ImageOff } from "lucide-react";
import { Button } from "@/components/button";
import { cn } from "@/lib/utils";

export function ScanPhoto({
  photoPath,
  photoUrl,
  alt,
  size = "thumb",
  onReload,
  reloadKey = 0,
}: {
  photoPath: string | null;
  photoUrl: string | null;
  alt: string;
  size?: "thumb" | "large";
  onReload?: () => void;
  /** Changes after the proof trail reloads, so a photo that failed earlier is requested again. */
  reloadKey?: number;
}) {
  const [failure, setFailure] = useState<{ url: string; reloadKey: number } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const failed = failure !== null && failure.url === photoUrl && failure.reloadKey === reloadKey;
  const unavailable = Boolean(photoPath) && (!photoUrl || failed);

  if (!photoPath) {
    return <span className="text-sm text-muted-foreground">No photo</span>;
  }

  if (unavailable || !photoUrl) {
    return (
      <div
        className={cn(
          "flex items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted text-xs text-muted-foreground",
          size === "thumb" ? "h-10 w-14 px-1" : "min-h-40 w-full flex-col p-4",
        )}
        role="status"
      >
        <ImageOff className="size-4 shrink-0" aria-hidden />
        <span>Photo unavailable</span>
        {size === "large" && onReload ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setFailure(null);
              setAttempt((current) => current + 1);
              onReload();
            }}
          >
            Reload
          </Button>
        ) : null}
      </div>
    );
  }

  const image = (
    <img
      key={`${attempt}-${reloadKey}`}
      src={photoUrl}
      alt={alt}
      loading="lazy"
      onError={() => {
        console.warn("Could not load the scan photo.");
        setFailure({ url: photoUrl, reloadKey });
      }}
      className={cn(
        "rounded-lg border border-border object-cover",
        size === "thumb" ? "h-10 w-14" : "max-h-96 w-full object-contain bg-muted",
      )}
    />
  );

  if (size === "large") {
    return (
      <a href={photoUrl} target="_blank" rel="noreferrer" className="block" aria-label={`Open ${alt} in a new tab`}>
        {image}
      </a>
    );
  }

  return image;
}
