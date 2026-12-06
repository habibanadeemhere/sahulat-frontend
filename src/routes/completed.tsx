import { createFileRoute } from "@tanstack/react-router";
import { Queue } from "@/components/sahulat/workflows";
import { pageHead } from "@/components/sahulat/layout";
export const Route = createFileRoute("/completed")({
  head: () =>
    pageHead(
      "Completed requests",
      "Completed requests for SAHULAT service operations in Karachi. Manage actual provider and customer request data.",
    ),
  component: Completed,
});
function Completed() {
  return <Queue completed />;
}
