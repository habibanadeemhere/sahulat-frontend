import { createFileRoute } from "@tanstack/react-router";
import { AddRequest } from "@/components/sahulat/workflows";
import { pageHead } from "@/components/sahulat/layout";
export const Route = createFileRoute("/add-request")({
  head: () =>
    pageHead(
      "Add customer request",
      "Add customer request for SAHULAT service operations in Karachi. Manage actual provider and customer request data.",
    ),
  component: AddRequest,
});
