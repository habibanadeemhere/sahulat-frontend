import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Plus,
  Send,
  Download,
  Search,
  ShieldCheck,
  Star,
  Upload,
  Database,
  CalendarDays,
  Users,
  Layers,
  Info,
  ArrowRight,
  CheckCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSahulat } from "./store";
import { Heading, Empty, Kpis, RequestTable, download } from "./dashboard";
import {
  matchingProviders,
  exportCsv,
  parseServices,
  parseProviders,
  parseAvailability,
  parseQueue,
  type Priority,
  type Catalog,
} from "@/lib/sahulat";
import history from "@/lib/booking-summary.json";
export function AddRequest() {
  const store = useSahulat();
  const navigate = useNavigate();
  const [area, setArea] = useState("");
  const [service, setService] = useState("");
  const [verified, setVerified] = useState(false);
  const [provider, setProvider] = useState("");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const [name, setName] = useState("");
  const [priority, setPriority] = useState<Priority>("Normal");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const areas = [...new Set(store.providers.flatMap((p) => p.areas_served))].sort();
  const matches = matchingProviders(store.providers, area, service, verified);
  const available = store.availability.filter((a) => a.provider_id === provider);
  const dates = [...new Set(available.map((a) => a.date))].sort();
  const slots = available.filter((a) => a.date === date);
  const ready = store.services.length > 0 && store.providers.length > 0;
  function submit(e: FormEvent) {
    e.preventDefault();
    try {
      store.add({
        customer_name: name,
        area,
        service_id: service,
        provider_id: provider,
        date,
        slot,
        priority,
        notes,
      });
      navigate({ to: "/queue" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to add request.");
    }
  }
  return (
    <>
      <Heading
        title="Add customer request"
        subtitle="The right service. The right provider. The right time."
      />
      <div className="form-layout">
        <form onSubmit={submit}>
          {!ready && (
            <div className="notice">
              <strong>Your provider catalog is not connected yet.</strong>Import services.csv and
              providers.csv to book with actual providers.{" "}
              <Link to="/system" className="text-lavender">
                Import catalog →
              </Link>
            </div>
          )}
          <section className="form-section">
            <h2>
              <span className="step">01</span>Service & location
            </h2>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="area">Karachi area</label>
                <select
                  id="area"
                  className="control"
                  required
                  value={area}
                  disabled={!ready}
                  onChange={(e) => {
                    setArea(e.target.value);
                    setProvider("");
                    setDate("");
                    setSlot("");
                  }}
                >
                  <option value="">Select area</option>
                  {areas.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="service">Service</label>
                <select
                  id="service"
                  className="control"
                  required
                  disabled={!ready}
                  value={service}
                  onChange={(e) => {
                    setService(e.target.value);
                    setProvider("");
                    setDate("");
                    setSlot("");
                  }}
                >
                  <option value="">Select service</option>
                  {store.services.map((s) => (
                    <option key={s.service_id} value={s.service_id}>
                      {s.service_name} · PKR {s.min_price_pkr.toLocaleString()}–
                      {s.max_price_pkr.toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>
          <section className="form-section">
            <h2>
              <span className="step">02</span>Provider & availability
            </h2>
            <label className="check-label mb-5">
              <input
                type="checkbox"
                checked={verified}
                onChange={(e) => {
                  setVerified(e.target.checked);
                  setProvider("");
                  setDate("");
                  setSlot("");
                }}
              />
              Verified providers only
              <ShieldCheck size={14} />
            </label>
            <div className="form-grid">
              <div className="field wide">
                <label htmlFor="provider">Provider</label>
                <select
                  id="provider"
                  className="control"
                  required
                  disabled={!area || !service}
                  value={provider}
                  onChange={(e) => {
                    setProvider(e.target.value);
                    setDate("");
                    setSlot("");
                  }}
                >
                  <option value="">
                    {area && service && !matches.length
                      ? "No matching providers"
                      : "Select provider"}
                  </option>
                  {matches.map((p) => (
                    <option key={p.provider_id} value={p.provider_id}>
                      {p.provider_name} · {p.rating_avg.toFixed(2)} ★ · {p.years_experience} years ·{" "}
                      {p.verified ? "Verified" : "Unverified"}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="date">Available date</label>
                <select
                  id="date"
                  className="control"
                  required
                  disabled={!provider}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setSlot("");
                  }}
                >
                  <option value="">Select date</option>
                  {dates.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="slot">Available time slot</label>
                <select
                  id="slot"
                  className="control"
                  required
                  disabled={!date}
                  value={slot}
                  onChange={(e) => setSlot(e.target.value)}
                >
                  <option value="">Select time</option>
                  {slots.map((s) => (
                    <option key={s.slot}>{s.slot}</option>
                  ))}
                </select>
              </div>
            </div>
          </section>
          <section className="form-section">
            <h2>
              <span className="step">03</span>Customer details
            </h2>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="name">Customer name</label>
                <input
                  id="name"
                  required
                  minLength={2}
                  className="control"
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Priority</label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant={priority === "Normal" ? "secondary" : "outline"}
                    className="flex-1 h-[41px]"
                    onClick={() => setPriority("Normal")}
                  >
                    Normal
                  </Button>
                  <Button
                    type="button"
                    variant={priority === "Urgent" ? "secondary" : "outline"}
                    className="flex-1 h-[41px]"
                    onClick={() => setPriority("Urgent")}
                  >
                    ⚡ Urgent
                  </Button>
                </div>
              </div>
              <div className="field wide">
                <label htmlFor="notes">
                  Notes <span className="micro-label">(optional)</span>
                </label>
                <textarea
                  id="notes"
                  className="control"
                  rows={3}
                  value={notes}
                  placeholder="Additional details for your provider"
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
          </section>
          {error && (
            <p role="alert" className="error-text">
              {error}
            </p>
          )}
          <div className="flex justify-between">
            <Button asChild variant="ghost">
              <Link to="/queue">Cancel</Link>
            </Button>
            <Button type="submit" disabled={!ready}>
              <Plus />
              Add to provider queue
              <ArrowRight />
            </Button>
          </div>
        </form>
        <aside>
          <div className="notice">
            <ShieldCheck size={22} />
            <strong>A better service match.</strong>Provider details and availability come directly
            from your catalog.
          </div>
          <div className="notice">
            <CalendarDays size={22} />
            <strong>Your slot, protected.</strong>Active requests cannot share the same provider,
            date, and time.
          </div>
          <div className="notice">
            <Layers size={22} />
            <strong>Priority without confusion.</strong>Urgent requests are dispatched first.
            Requests at the same priority keep their arrival order.
          </div>
        </aside>
      </div>
    </>
  );
}
export function Directory() {
  const { providers, services } = useSahulat();
  const [search, setSearch] = useState("");
  const [area, setArea] = useState("");
  const [service, setService] = useState("");
  const [verified, setVerified] = useState(false);
  const areas = [...new Set(providers.flatMap((p) => p.areas_served))].sort();
  const matches = matchingProviders(providers, area, service, verified).filter((p) =>
    `${p.provider_name} ${p.provider_id}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      <Heading
        title="Provider directory"
        subtitle="Discover the people powering everyday services."
      >
        <span className="badge">
          <Users size={13} />
          {providers.length} providers
        </span>
      </Heading>
      <div className="filters">
        <div className="search-wrap">
          <Search />
          <input
            className="control"
            aria-label="Search providers"
            placeholder="Search name or provider ID"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter service"
          className="control w-auto"
          value={service}
          onChange={(e) => setService(e.target.value)}
        >
          <option value="">All services</option>
          {services.map((s) => (
            <option key={s.service_id} value={s.service_id}>
              {s.service_name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter area"
          className="control w-auto"
          value={area}
          onChange={(e) => setArea(e.target.value)}
        >
          <option value="">All areas</option>
          {areas.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
        <label className="check-label">
          <input
            type="checkbox"
            checked={verified}
            onChange={(e) => setVerified(e.target.checked)}
          />
          Verified only
        </label>
      </div>
      {matches.length ? (
        <div className="provider-grid">
          {matches.map((p) => (
            <article className="panel" key={p.provider_id}>
              <div className="provider-head">
                <span className="avatar">
                  {p.provider_name
                    .split(" ")
                    .map((s) => s[0])
                    .slice(0, 2)
                    .join("")}
                </span>
                <div>
                  <h3>{p.provider_name}</h3>
                  <small>{p.provider_id}</small>
                </div>
              </div>
              <span className="badge">
                {services.find((s) => s.service_id === p.service_id)?.service_name || p.service_id}
              </span>
              <div className="provider-meta">
                <span className="flex items-center gap-1">
                  <Star size={13} className="text-warning" />
                  <strong>{p.rating_avg.toFixed(2)}</strong>
                </span>
                <span>{p.years_experience} years experience</span>
              </div>
              <p className="subtitle mb-4">{p.areas_served.join(" · ")}</p>
              <span className={`badge ${p.verified ? "completed" : ""}`}>
                <ShieldCheck size={11} />
                {p.verified ? "Verified" : "Unverified"}
              </span>
            </article>
          ))}
        </div>
      ) : (
        <section className="panel">
          <Empty
            title={providers.length ? "No matching providers" : "Your provider directory awaits"}
            description={
              providers.length
                ? "Try another search or filter."
                : "Import your provider catalog to see real profiles."
            }
            action={false}
          />
          {!providers.length && (
            <div className="flex justify-center pb-4">
              <Button asChild variant="outline" size="sm">
                <Link to="/system">
                  <Upload />
                  Import provider catalog
                </Link>
              </Button>
            </div>
          )}
        </section>
      )}
    </>
  );
}
export function Queue({ completed = false }: { completed?: boolean }) {
  const store = useSahulat();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [message, setMessage] = useState("");
  const rows = store.queue.filter(
    (q) =>
      (!completed || q.status === "Completed") &&
      (status === "All" || q.status === status) &&
      `${q.customer_name} ${q.provider_name} ${q.queue_id}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <>
      <Heading
        title={completed ? "Completed requests" : "Queue management"}
        subtitle={
          completed
            ? "A record of every successfully completed service."
            : "Every request in order. Every provider in sync."
        }
      >
        <Button asChild>
          <Link to="/add-request">
            <Plus />
            Add request
          </Link>
        </Button>
      </Heading>
      {!completed && <Kpis />}
      <div className="filters">
        <div className="search-wrap">
          <Search />
          <input
            className="control"
            aria-label="Search requests"
            placeholder="Search customer, provider, or request ID"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {!completed && (
          <select
            aria-label="Filter status"
            className="control w-auto"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {["All", "Waiting", "Dispatched", "Completed", "Cancelled"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        )}
        <div className="ml-auto flex gap-2">
          <Button
            variant="outline"
            onClick={() =>
              download(exportCsv(completed ? rows : store.queue), "sahulat_provider_queue.csv")
            }
          >
            <Download />
            Export CSV
          </Button>
          {!completed && (
            <Button
              onClick={() => {
                try {
                  const q = store.dispatch();
                  setMessage(`Dispatched ${q.queue_id} · ${q.customer_name}`);
                } catch (e) {
                  setMessage(e instanceof Error ? e.message : "Unable to dispatch.");
                }
              }}
              disabled={!store.queue.some((q) => q.status === "Waiting")}
            >
              <Send />
              Dispatch next
            </Button>
          )}
        </div>
      </div>
      {message && (
        <p role="status" className="success-text mb-5">
          {message}
        </p>
      )}
      <section className="panel table-panel">
        <div className="table-toolbar">
          <h3>
            {completed ? "Completed requests" : "Live queue"}
            <span className="count">{rows.length}</span>
          </h3>
          <span className="micro-label">
            {completed ? "Service archive" : "Urgent first · FIFO within priority"}
          </span>
        </div>
        {rows.length ? (
          <RequestTable rows={rows} manage={!completed} />
        ) : (
          <Empty
            title={completed ? "No completed requests yet" : "Your queue is clear"}
            description={
              completed
                ? "Completed live requests will appear here."
                : "Ready for your next customer request."
            }
            action={!completed}
          />
        )}
      </section>
      {completed && (
        <section className="panel table-panel mt-7">
          <div className="table-toolbar">
            <h3>Historical completed bookings</h3>
            <span className="badge">
              <CheckCheck size={12} />
              {history.statuses.Completed.toLocaleString()} completed
            </span>
          </div>
          <p className="subtitle px-5 pb-5">
            Recorded in bookings.csv. Historical bookings are separate from your live queue.
          </p>
        </section>
      )}
    </>
  );
}
export function System() {
  const store = useSahulat();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function load(file: File, key: keyof Catalog | "queue") {
    try {
      const text = await file.text();
      if (key === "queue") {
        const q = parseQueue(text);
        store.setQueue(q);
        setMessage(`Imported ${q.length} queue requests.`);
      } else {
        const data =
          key === "services"
            ? parseServices(text)
            : key === "providers"
              ? parseProviders(text)
              : parseAvailability(text);
        store.setCatalog(key, data);
        setMessage(`Imported ${data.length} ${key} records.`);
      }
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to import file.");
    }
  }
  return (
    <>
      <Heading
        title="System information"
        subtitle="Your workspace, catalog, and data connections."
      />
      <div className="notice">
        <Info size={20} />
        <strong>Session workspace</strong>Imported catalogs and queue changes stay in this open
        session. Download the queue JSON before leaving to restore it later. Historical booking
        analytics are included from your uploaded dataset.
      </div>
      {message && (
        <p role="status" className="success-text mb-5">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="error-text">
          {error}
        </p>
      )}
      <div className="section-title">
        <h2>Data sources</h2>
        <span className="micro-label">Actual records only</span>
      </div>
      {(
        [
          {
            key: "services",
            title: "Service catalog",
            file: "services.csv",
            count: store.services.length,
            icon: Layers,
          },
          {
            key: "providers",
            title: "Provider directory",
            file: "providers.csv",
            count: store.providers.length,
            icon: Users,
          },
          {
            key: "availability",
            title: "Provider availability",
            file: "provider_availability.csv",
            count: store.availability.length,
            icon: CalendarDays,
          },
          {
            key: "queue",
            title: "Saved provider queue",
            file: "provider_queue.json",
            count: store.queue.length,
            icon: Database,
          },
        ] as const
      ).map((item) => (
        <div className="import-item" key={item.key}>
          <div className="flex items-center gap-4">
            <div className="kpi-icon">
              <item.icon />
            </div>
            <div>
              <h3>{item.title}</h3>
              <p>
                {item.file} · {item.count.toLocaleString()} records
              </p>
            </div>
          </div>
          <label className="import-label">
            <Upload size={14} />
            Import file
            <input
              type="file"
              aria-label={`Import ${item.file}`}
              accept={item.key === "queue" ? ".json" : ".csv"}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void load(file, item.key);
                e.target.value = "";
              }}
            />
          </label>
        </div>
      ))}
      <div className="import-item">
        <div>
          <h3>Historical bookings</h3>
          <p>
            bookings.csv · {history.total.toLocaleString()} records · service names from
            bookings_lookup.xlsx
          </p>
        </div>
        <span className="badge completed">Connected</span>
      </div>
      <div className="flex gap-3 mt-7">
        <Button
          variant="outline"
          onClick={() =>
            download(
              JSON.stringify(store.queue, null, 2),
              "provider_queue.json",
              "application/json",
            )
          }
        >
          <Download />
          Download queue JSON
        </Button>
        <Button asChild>
          <Link to="/add-request">
            Add request
            <ArrowRight />
          </Link>
        </Button>
      </div>
    </>
  );
}
