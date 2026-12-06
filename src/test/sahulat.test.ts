import { describe, it, expect } from "vitest";
import {
  addRequest,
  nextRequest,
  slotBooked,
  matchingProviders,
  exportCsv,
  type Request,
  type Catalog,
} from "@/lib/sahulat";
const catalog: Catalog = {
  services: [
    {
      service_id: "S004",
      service_name: "Deep Cleaning",
      category: "Home",
      min_price_pkr: 1000,
      max_price_pkr: 3000,
    },
  ],
  providers: [
    {
      provider_id: "P0001",
      provider_name: "Test Provider",
      service_id: "S004",
      areas_served: ["DHA"],
      rating_avg: 4.5,
      years_experience: 5,
      verified: true,
    },
  ],
  availability: [{ provider_id: "P0001", date: "2026-12-06", slot: "11:00" }],
};
const input = {
  customer_name: "Ayesha Khan",
  area: "DHA",
  service_id: "S004",
  provider_id: "P0001",
  date: "2026-12-06",
  slot: "11:00",
  priority: "Normal" as const,
  notes: "",
};
function item(id: string, priority: Request["priority"], created_at: string): Request {
  return {
    ...input,
    queue_id: id,
    priority,
    created_at,
    service_name: "Deep Cleaning",
    provider_name: "Test Provider",
    status: "Waiting",
  };
}
describe("Sahulat queue rules", () => {
  it("dispatches Urgent ahead of Normal", () =>
    expect(
      nextRequest([
        item("Q001", "Normal", "2026-12-06T10:00:00"),
        item("Q002", "Urgent", "2026-12-06T11:00:00"),
      ])?.queue_id,
    ).toBe("Q002"));
  it("preserves FIFO within a priority", () =>
    expect(
      nextRequest([
        item("Q002", "Urgent", "2026-12-06T11:00:00"),
        item("Q001", "Urgent", "2026-12-06T10:00:00"),
      ])?.queue_id,
    ).toBe("Q001"));
  it("prevents duplicate active provider slots", () =>
    expect(() => addRequest([item("Q001", "Normal", "2026-12-06")], input, catalog)).toThrow(
      "already booked",
    ));
  it("releases cancelled slots", () =>
    expect(
      slotBooked(
        [{ ...item("Q001", "Normal", "2026-12-06"), status: "Cancelled" }],
        "P0001",
        "2026-12-06",
        "11:00",
      ),
    ).toBe(false));
  it("rejects names under two characters", () =>
    expect(() => addRequest([], { ...input, customer_name: " " }, catalog)).toThrow("at least 2"));
  it("uses only listed availability", () =>
    expect(() => addRequest([], { ...input, slot: "23:00" }, catalog)).toThrow("available"));
  it("filters verified providers", () =>
    expect(
      matchingProviders(
        [
          ...catalog.providers,
          {
            ...catalog.providers[0],
            provider_id: "P0002",
            provider_name: "Unverified",
            service_id: "S004",
            areas_served: ["DHA"],
            rating_avg: 5,
            years_experience: 3,
            verified: false,
          },
        ],
        "DHA",
        "S004",
        true,
      ).map((p) => p.provider_id),
    ).toEqual(["P0001"]));
  it("creates Q001 with Waiting status", () =>
    expect(addRequest([], input, catalog)).toMatchObject({
      queue_id: "Q001",
      status: "Waiting",
      customer_name: "Ayesha Khan",
    }));
  it("exports empty queues with headers", () =>
    expect(exportCsv([])).toContain("queue_id,customer_name,area,service_id"));
});
