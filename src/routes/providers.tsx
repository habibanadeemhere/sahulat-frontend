import { createFileRoute } from "@tanstack/react-router";
import { Directory } from "@/components/sahulat/workflows";
import { pageHead } from "@/components/sahulat/layout";
export const Route = createFileRoute("/providers")({
  head: () =>
    pageHead(
      "Provider directory",
      "Provider directory for SAHULAT service operations in Karachi. Manage actual provider and customer request data.",
    ),
  component: Directory,
});
