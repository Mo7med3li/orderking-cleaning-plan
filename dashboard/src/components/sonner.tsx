import { Toaster as Sonner } from "sonner";
import { CircleCheck, OctagonX, TriangleAlert } from "lucide-react";

/** Shows success and error notifications at the bottom right of the dashboard. */
export function Toaster() {
  return (
    <Sonner
      theme="light"
      position="bottom-right"
      className="toaster"
      richColors
      closeButton
      icons={{
        success: <CircleCheck className="size-4" />,
        warning: <TriangleAlert className="size-4" />,
        error: <OctagonX className="size-4" />,
      }}
    />
  );
}
