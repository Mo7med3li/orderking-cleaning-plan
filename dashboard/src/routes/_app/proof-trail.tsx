import { createFileRoute } from "@tanstack/react-router";
import { ProofTrailPage } from "@/pages/proof-trail-page";

export const Route = createFileRoute("/_app/proof-trail")({
  component: ProofTrailPage,
});
