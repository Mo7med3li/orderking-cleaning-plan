import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/button";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";

/** Light and dark switch. Its label names the theme that a click will apply. */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  const label = next === "dark" ? "Switch to dark mode" : "Switch to light mode";

  return (
    <Button
      variant="outline"
      size="icon"
      className={cn("size-9", className)}
      aria-label={label}
      title={label}
      onClick={toggleTheme}
    >
      {theme === "dark" ? <Sun className="size-4" aria-hidden /> : <Moon className="size-4" aria-hidden />}
    </Button>
  );
}
