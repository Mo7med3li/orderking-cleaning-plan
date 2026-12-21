import { createFileRoute } from "@tanstack/react-router";
import { OverduePage } from "@/pages/overdue-page";

export const Route = createFileRoute("/_app/overdue")({
  component: OverduePage,
});
