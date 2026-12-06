import { createFileRoute } from "@tanstack/react-router";
import { Overview } from "@/components/sahulat/dashboard";
import { pageHead } from "@/components/sahulat/layout";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Overview",
      "Overview for SAHULAT service operations in Karachi. Manage actual provider and customer request data.",
    ),
  component: Overview,
});
