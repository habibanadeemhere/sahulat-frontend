import { createFileRoute } from "@tanstack/react-router";
import { System } from "@/components/sahulat/workflows";
import { pageHead } from "@/components/sahulat/layout";
export const Route = createFileRoute("/system")({
  head: () =>
    pageHead(
      "System information",
      "System information for SAHULAT service operations in Karachi. Manage actual provider and customer request data.",
    ),
  component: System,
});
