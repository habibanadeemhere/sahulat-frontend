import Papa from "papaparse";
import { z } from "zod";
export const statuses = ["Waiting", "Dispatched", "Completed", "Cancelled"] as const;
export type Status = (typeof statuses)[number];
export type Priority = "Normal" | "Urgent";
export interface Service {
  service_id: string;
  service_name: string;
  category: string;
  min_price_pkr: number;
  max_price_pkr: number;
}
export interface Provider {
  provider_id: string;
  provider_name: string;
  service_id: string;
  areas_served: string[];
  rating_avg: number;
  years_experience: number;
  verified: boolean;
}
export interface Availability {
  provider_id: string;
  date: string;
  slot: string;
}
export const requestSchema = z.object({
  queue_id: z.string(),
  customer_name: z.string().min(2),
  area: z.string(),
  service_id: z.string(),
  service_name: z.string(),
  provider_id: z.string(),
  provider_name: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slot: z.string().min(1),
  priority: z.enum(["Normal", "Urgent"]),
  status: z.enum(statuses),
  notes: z.string().default(""),
  created_at: z.string(),
});
export type Request = z.infer<typeof requestSchema>;
export interface Catalog {
  services: Service[];
  providers: Provider[];
  availability: Availability[];
}
export function parseRows(text: string): Record<string, string>[] {
  const result = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim().replace(/^\uFEFF/, ""),
  });
  if (result.errors.length)
    throw new Error("This CSV could not be read. Check its columns and formatting.");
  return result.data;
}
const required = (row: Record<string, string>, key: string) => {
  const value = row[key]?.trim();
  if (!value) throw new Error(`Missing ${key} in your CSV.`);
  return value;
};
const number = (row: Record<string, string>, key: string) => {
  const value = Number(required(row, key));
  if (!Number.isFinite(value)) throw new Error(`Invalid ${key} in your CSV.`);
  return value;
};
export function parseServices(text: string): Service[] {
  return parseRows(text).map((r) => ({
    service_id: required(r, "service_id"),
    service_name: required(r, "service_name"),
    category: r["category"] || "Other",
    min_price_pkr: number(r, "min_price_pkr"),
    max_price_pkr: number(r, "max_price_pkr"),
  }));
}
export function parseProviders(text: string): Provider[] {
  return parseRows(text).map((r) => ({
    provider_id: required(r, "provider_id"),
    provider_name: required(r, "provider_name"),
    service_id: required(r, "service_id"),
    areas_served: required(r, "areas_served")
      .split(";")
      .map((a) => a.trim()),
    rating_avg: number(r, "rating_avg"),
    years_experience: number(r, "years_experience"),
    verified: ["true", "1", "yes"].includes((r["verified"] || "").toLowerCase()),
  }));
}
export function parseAvailability(text: string): Availability[] {
  return parseRows(text).map((r) => ({
    provider_id: required(r, "provider_id"),
    date: required(r, "date"),
    slot: required(r, "slot"),
  }));
}
export function parseQueue(text: string): Request[] {
  return z.array(requestSchema).parse(JSON.parse(text));
}
export function matchingProviders(
  providers: Provider[],
  area: string,
  serviceId: string,
  verified: boolean,
): Provider[] {
  return providers
    .filter(
      (p) =>
        (!area || p.areas_served.includes(area)) &&
        (!serviceId || p.service_id === serviceId) &&
        (!verified || p.verified),
    )
    .sort((a, b) => Number(b.verified) - Number(a.verified) || b.rating_avg - a.rating_avg);
}
export function nextRequest(queue: Request[]): Request | undefined {
  return queue
    .filter((q) => q.status === "Waiting")
    .sort(
      (a, b) =>
        Number(b.priority === "Urgent") - Number(a.priority === "Urgent") ||
        a.created_at.localeCompare(b.created_at),
    )[0];
}
export function slotBooked(
  queue: Request[],
  providerId: string,
  date: string,
  slot: string,
  excludeId = "",
): boolean {
  return queue.some(
    (q) =>
      q.queue_id !== excludeId &&
      q.provider_id === providerId &&
      q.date === date &&
      q.slot === slot &&
      (q.status === "Waiting" || q.status === "Dispatched"),
  );
}
export function addRequest(
  queue: Request[],
  input: Omit<Request, "queue_id" | "status" | "created_at" | "service_name" | "provider_name">,
  catalog: Catalog,
): Request {
  if (input.customer_name.trim().length < 2)
    throw new Error("Customer name must be at least 2 characters.");
  const service = catalog.services.find((s) => s.service_id === input.service_id);
  const provider = catalog.providers.find((p) => p.provider_id === input.provider_id);
  if (
    !service ||
    !provider ||
    provider.service_id !== service.service_id ||
    !provider.areas_served.includes(input.area)
  )
    throw new Error("Select a provider offering this service in your area.");
  if (
    !catalog.availability.some(
      (a) => a.provider_id === input.provider_id && a.date === input.date && a.slot === input.slot,
    )
  )
    throw new Error("Choose an available provider date and time slot.");
  if (slotBooked(queue, input.provider_id, input.date, input.slot))
    throw new Error("This provider is already booked for that date and time.");
  const highest = queue.reduce((n, q) => Math.max(n, Number(q.queue_id.replace(/^Q/, "")) || 0), 0);
  return requestSchema.parse({
    ...input,
    customer_name: input.customer_name.trim(),
    notes: input.notes.trim(),
    queue_id: `Q${String(highest + 1).padStart(3, "0")}`,
    status: "Waiting",
    service_name: service.service_name,
    provider_name: provider.provider_name,
    created_at: new Date().toISOString(),
  });
}
export function exportCsv(queue: Request[]): string {
  return Papa.unparse(
    {
      fields: [
        "queue_id",
        "customer_name",
        "area",
        "service_id",
        "service_name",
        "provider_id",
        "provider_name",
        "date",
        "slot",
        "priority",
        "status",
        "notes",
        "created_at",
      ],
      data: queue.map((q) => [
        q.queue_id,
        q.customer_name,
        q.area,
        q.service_id,
        q.service_name,
        q.provider_id,
        q.provider_name,
        q.date,
        q.slot,
        q.priority,
        q.status,
        q.notes,
        q.created_at,
      ]),
    },
    { escapeFormulae: true },
  );
}
