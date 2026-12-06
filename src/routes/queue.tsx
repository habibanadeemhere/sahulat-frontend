import { createFileRoute } from "@tanstack/react-router";
import { Queue } from "@/components/sahulat/workflows";
import { pageHead } from "@/components/sahulat/layout";
export const Route = createFileRoute("/queue")({
  head: () =>
    pageHead(
      "Queue management",
      "Queue management for SAHULAT service operations in Karachi. Manage actual provider and customer request data.",
    ),
  component: Queue,
});
