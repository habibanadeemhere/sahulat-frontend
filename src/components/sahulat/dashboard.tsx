import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Plus,
  ArrowUpRight,
  CalendarDays,
  Layers,
  Clock3,
  Send,
  CheckCheck,
  Sparkles,
  ChartNoAxesCombined,
  MoreHorizontal,
  ArrowRight,
  Download,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { useSahulat } from "./store";
import sculpture from "@/assets/sahulat-sculpture.asset.json";
import history from "@/lib/booking-summary.json";
import { exportCsv, type Request } from "@/lib/sahulat";
export function download(text: string, name: string, type = "text/csv") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
export function Empty({
  title = "No requests yet",
  description = "Your live queue is clear.",
  action = true,
}: {
  title?: string;
  description?: string;
  action?: boolean;
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Layers size={22} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action && (
        <Button variant="outline" size="sm" asChild>
          <Link to="/add-request">
            <Plus />
            Add first request
          </Link>
        </Button>
      )}
    </div>
  );
}
export function Heading({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="heading-row">
      <div>
        <h1>{title}</h1>
        <p className="subtitle">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}
export function Kpis({ historical = false }: { historical?: boolean }) {
  const { queue } = useSahulat();
  const values = historical
    ? [
        history.total,
        history.statuses.Pending,
        history.statuses["In Progress"],
        history.statuses.Completed,
      ]
    : [
        queue.length,
        ...["Waiting", "Dispatched", "Completed"].map(
          (s) => queue.filter((q) => q.status === s).length,
        ),
      ];
  return (
    <div className="kpi-grid">
      {[
        {
          label: historical ? "Total Bookings" : "Total Requests",
          icon: Layers,
          note: historical ? "From your booking dataset" : "All queue requests",
        },
        {
          label: historical ? "Pending Bookings" : "Waiting Requests",
          icon: Clock3,
          note: historical
            ? "Awaiting service"
            : `${queue.filter((q) => q.status === "Waiting" && q.priority === "Urgent").length} urgent in queue`,
        },
        {
          label: historical ? "In Progress" : "Dispatched Requests",
          icon: Send,
          note: historical ? "Services underway" : "Assigned and on the way",
        },
        {
          label: historical ? "Completed Bookings" : "Completed Requests",
          icon: CheckCheck,
          note: "Successfully completed",
        },
      ].map((k, i) => (
        <div className="kpi" key={k.label}>
          <div className="kpi-top">
            <span>{k.label}</span>
            <div className="kpi-icon">
              <k.icon />
            </div>
          </div>
          <div className="kpi-value">{values[i]?.toLocaleString()}</div>
          <div className="kpi-note">
            <span>{k.note}</span>
            <ArrowUpRight size={11} className="ml-auto text-muted-foreground" />
          </div>
        </div>
      ))}
    </div>
  );
}
const chartColors = [
  "var(--lavender)",
  "var(--ice)",
  "var(--warning)",
  "var(--muted-foreground)",
  "var(--primary)",
];
export function Analytics({ historical = false }: { historical?: boolean }) {
  const { queue } = useSahulat();
  const distribution = historical
    ? Object.entries(history.statuses).map(([name, value]) => ({ name, value }))
    : ["Waiting", "Dispatched", "Completed", "Cancelled"].map((name) => ({
        name,
        value: queue.filter((q) => q.status === name).length,
      }));
  const demand = historical
    ? history.demand
    : Object.entries(
        queue.reduce<Record<string, number>>(
          (a, q) => ({ ...a, [q.service_name]: (a[q.service_name] || 0) + 1 }),
          {},
        ),
      )
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value);
  const total = historical ? history.total : queue.length;
  return (
    <>
      <div className="section-title">
        <div>
          <h2>Operations analytics</h2>
          <p>
            {historical ? "Your booking history, at a glance." : "A clear view of your live queue."}
          </p>
        </div>
        <span className="micro-label">{historical ? "BOOKING HISTORY" : "LIVE QUEUE"}</span>
      </div>
      <div className="analytics-grid">
        <section className="panel">
          <div className="panel-heading">
            <h3>Request status</h3>
            <MoreHorizontal size={16} className="text-muted-foreground" />
          </div>
          <div className="donut-wrap">
            {total > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distribution.filter((d) => d.value > 0)}
                    dataKey="value"
                    innerRadius={51}
                    outerRadius={64}
                    stroke="none"
                    paddingAngle={4}
                  >
                    {distribution
                      .filter((d) => d.value > 0)
                      .map((d, i) => (
                        <Cell key={d.name} fill={chartColors[i % chartColors.length]} />
                      ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      color: "var(--foreground)",
                      borderRadius: 6,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="donut-empty" />
            )}
            <div className="donut-center">
              <strong>{total.toLocaleString()}</strong>
              <span>{historical ? "Total bookings" : "Total requests"}</span>
            </div>
          </div>
          <div className="legend">
            {distribution.map((d) => (
              <span key={d.name}>
                <i />
                {d.name}
              </span>
            ))}
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <h3>Service demand</h3>
            <span className="micro-label">Top services</span>
          </div>
          {demand.length ? (
            <ResponsiveContainer width="100%" height={195}>
              <BarChart
                data={demand.slice(0, 5)}
                layout="vertical"
                margin={{ top: 20, left: 0, right: 18, bottom: 0 }}
              >
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={105}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 9 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "var(--secondary)" }}
                  contentStyle={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    borderRadius: 6,
                  }}
                />
                <Bar dataKey="value" fill="var(--lavender)" barSize={8} radius={3} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="chart-empty">
              <ChartNoAxesCombined />
              <span>No service demand yet</span>
              <small>Waiting for your first request</small>
            </div>
          )}
        </section>
        <section className="panel">
          <div className="panel-heading">
            <h3>Queue priority</h3>
            <span className="micro-label">Live requests</span>
          </div>
          {(["Urgent", "Normal"] as const).map((p) => {
            const count = queue.filter((q) => q.priority === p).length;
            return (
              <div key={p}>
                <div className="priority-stat">
                  <span>{p === "Urgent" ? "⚡ Urgent" : "Normal"}</span>
                  <strong>{count}</strong>
                </div>
                <div className={`priority-track ${p === "Urgent" ? "urgent-track" : ""}`}>
                  <progress max={Math.max(queue.length, 1)} value={count} />
                </div>
              </div>
            );
          })}
          <p className="micro-label mt-6">
            {queue.length
              ? "Urgent requests are dispatched first."
              : "No live queue priorities recorded."}
          </p>
        </section>
      </div>
    </>
  );
}
export function RequestTable({ rows, manage = false }: { rows: Request[]; manage?: boolean }) {
  const { update, remove } = useSahulat();
  const [error, setError] = useState("");
  return (
    <>
      {error && <p className="error-text px-5">{error}</p>}
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {[
                "Request ID",
                "Customer",
                "Service / Provider",
                "Schedule",
                "Priority",
                "Status",
                ...(manage ? ["Actions"] : []),
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((q) => (
              <tr key={q.queue_id}>
                <td className="text-lavender">{q.queue_id}</td>
                <td>
                  {q.customer_name}
                  <small>{q.area}</small>
                </td>
                <td>
                  {q.service_name}
                  <small>{q.provider_name}</small>
                </td>
                <td>
                  {q.date}
                  <small>{q.slot}</small>
                </td>
                <td>
                  <span className={`badge ${q.priority.toLowerCase()}`}>{q.priority}</span>
                </td>
                <td>
                  {manage ? (
                    <select
                      aria-label={`Status for ${q.queue_id}`}
                      className="control"
                      value={q.status}
                      onChange={(e) => {
                        try {
                          update(q.queue_id, e.target.value as Request["status"]);
                          setError("");
                        } catch (e) {
                          setError(e instanceof Error ? e.message : "Unable to update.");
                        }
                      }}
                    >
                      {["Waiting", "Dispatched", "Completed", "Cancelled"].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  ) : (
                    <span className={`badge ${q.status.toLowerCase()}`}>{q.status}</span>
                  )}
                </td>
                {manage && (
                  <td>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (window.confirm(`Remove request ${q.queue_id}?`)) remove(q.queue_id);
                      }}
                    >
                      Remove
                    </Button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
export function Overview() {
  const { queue } = useSahulat();
  const [date, setDate] = useState("");
  const [source, setSource] = useState<"history" | "queue">("history");
  useEffect(
    () =>
      setDate(
        new Date().toLocaleDateString("en-GB", {
          weekday: "short",
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      ),
    [],
  );
  return (
    <>
      <Heading
        title="Welcome back, Operations"
        subtitle="Here’s what’s happening across your service network."
      >
        <span className="date">
          <CalendarDays size={14} />
          {date}
        </span>
      </Heading>
      <section className="welcome-banner">
        <img src={sculpture.url} alt="Interlocking violet glass and titanium Sahulat sculpture" />
        <div className="banner-copy">
          <div className="eyebrow">
            <Sparkles size={12} /> YOUR OPERATIONS, ELEVATED
          </div>
          <h2>
            Everyday services.
            <br />
            Extraordinary coordination.
          </h2>
          <p>A connected view of your services, providers, and requests.</p>
          <Button asChild size="sm">
            <Link to="/add-request">
              <Plus />
              Add Customer Request
              <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </section>
      <div className="section-title">
        <h2>At a glance</h2>
        <div className="flex gap-1">
          <Button
            variant={source === "history" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setSource("history")}
          >
            Booking history
          </Button>
          <Button
            variant={source === "queue" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setSource("queue")}
          >
            Live queue
          </Button>
        </div>
      </div>
      <Kpis historical={source === "history"} />
      <Analytics historical={source === "history"} />
      <section className="panel table-panel">
        <div className="table-toolbar">
          <h3>
            Live request queue<span className="count">{queue.length}</span>
          </h3>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/queue">
              View all requests
              <ArrowRight />
            </Link>
          </Button>
        </div>
        {queue.length ? (
          <RequestTable rows={queue.slice(-5).reverse()} />
        ) : (
          <>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      "Request ID",
                      "Customer",
                      "Service / Provider",
                      "Schedule",
                      "Priority",
                      "Status",
                    ].map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
              </table>
            </div>
            <Empty />
          </>
        )}
      </section>
    </>
  );
}
export function Reports() {
  const { queue } = useSahulat();
  return (
    <>
      <Heading title="Reports & exports" subtitle="Your operations, measured with real data.">
        <Button onClick={() => download(exportCsv(queue), "sahulat_provider_queue.csv")}>
          <Download />
          Export queue CSV
        </Button>
      </Heading>
      <Kpis />
      <Analytics />
      <section className="mt-8">
        <div className="section-title">
          <h2>Historical bookings</h2>
          <span className="micro-label">
            bookings.csv · {history.total.toLocaleString()} records
          </span>
        </div>
        <Kpis historical />
        <Analytics historical />
      </section>
    </>
  );
}
