import { createFileRoute } from "@tanstack/react-router";
import { Reports } from "@/components/sahulat/dashboard";
import { pageHead } from "@/components/sahulat/layout";
export const Route = createFileRoute("/reports")({
  head: () =>
    pageHead(
      "Reports & exports",
      "Reports & exports for SAHULAT service operations in Karachi. Manage actual provider and customer request data.",
    ),
  component: Reports,
});
