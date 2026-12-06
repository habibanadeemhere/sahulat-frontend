import { createContext, useContext, useState, type ReactNode } from "react";
import {
  type Catalog,
  type Request,
  type Status,
  addRequest,
  nextRequest,
  slotBooked,
} from "@/lib/sahulat";
import initialAvailability from "@/lib/initial-availability.json";
import initialCatalog from "@/lib/initial-catalog.json";
interface Store extends Catalog {
  queue: Request[];
  setCatalog: (key: keyof Catalog, value: Catalog[keyof Catalog]) => void;
  setQueue: (queue: Request[]) => void;
  add: (input: Parameters<typeof addRequest>[1]) => Request;
  dispatch: () => Request;
  update: (id: string, status: Status) => void;
  remove: (id: string) => void;
}
const Context = createContext<Store | undefined>(undefined);
export function SahulatProvider({ children }: { children: ReactNode }) {
  const [catalog, setData] = useState<Catalog>({
    services: initialCatalog.services,
    providers: initialCatalog.providers,
    availability: initialAvailability,
  });
  const [queue, setQueue] = useState<Request[]>([]);
  const value: Store = {
    ...catalog,
    queue,
    setQueue,
    setCatalog: (key, value) => setData((prev) => ({ ...prev, [key]: value })),
    add: (input) => {
      const item = addRequest(queue, input, catalog);
      setQueue((prev) => [...prev, item]);
      return item;
    },
    dispatch: () => {
      const item = nextRequest(queue);
      if (!item) throw new Error("No waiting requests to dispatch.");
      setQueue((prev) =>
        prev.map((q) => (q.queue_id === item.queue_id ? { ...q, status: "Dispatched" } : q)),
      );
      return item;
    },
    update: (id, status) => {
      const item = queue.find((q) => q.queue_id === id);
      if (!item) throw new Error("Request not found.");
      if (
        (status === "Waiting" || status === "Dispatched") &&
        slotBooked(queue, item.provider_id, item.date, item.slot, id)
      )
        throw new Error("This provider slot is already booked.");
      setQueue((prev) => prev.map((q) => (q.queue_id === id ? { ...q, status } : q)));
    },
    remove: (id) => setQueue((prev) => prev.filter((q) => q.queue_id !== id)),
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useSahulat() {
  const value = useContext(Context);
  if (!value) throw new Error("SahulatProvider is required.");
  return value;
}
