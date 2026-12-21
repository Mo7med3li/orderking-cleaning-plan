import { Toaster as Sonner } from "sonner";
import { CircleCheck, OctagonX, TriangleAlert } from "lucide-react";
import { useTheme } from "@/hooks/use-theme";

/** Shows success and error notifications at the bottom right of the dashboard, in the selected theme. */
export function Toaster() {
  const { theme } = useTheme();

  return (
    <Sonner
      theme={theme}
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
