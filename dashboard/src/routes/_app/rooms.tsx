import { createFileRoute } from "@tanstack/react-router";
import { RoomsPage } from "@/pages/rooms-page";

export const Route = createFileRoute("/_app/rooms")({
  component: RoomsPage,
});
