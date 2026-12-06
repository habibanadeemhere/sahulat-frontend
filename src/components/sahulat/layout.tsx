import { Link, useLocation } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  LayoutDashboard,
  Plus,
  Users,
  Layers,
  CheckCheck,
  ChartNoAxesCombined,
  Info,
  ChevronRight,
  ChevronsUpDown,
  Bell,
  Search,
  Menu,
  MapPin,
  ShieldCheck,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
export const navigation = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/add-request", label: "Add Customer Request", icon: Plus },
  { to: "/providers", label: "Provider Directory", icon: Users },
  { to: "/queue", label: "Queue Management", icon: Layers },
  { to: "/completed", label: "Completed Requests", icon: CheckCheck },
  { to: "/reports", label: "Reports & Exports", icon: ChartNoAxesCombined },
  { to: "/system", label: "System Information", icon: Info },
] as const;
function Logo() {
  return (
    <div className="brand">
      <svg className="brand-symbol" viewBox="0 0 36 40" fill="none" aria-label="Sahulat logo">
        <path d="M18 3 32 11v9L18 28 4 20v-9L18 3Z" stroke="currentColor" strokeWidth="3" />
        <path d="m4 20 14-8 14 8v9l-14 8L4 29v-9Z" stroke="currentColor" strokeWidth="3" />
      </svg>
      <div>
        <div className="brand-name">SAHULAT</div>
        <div className="brand-caption">Service Operations</div>
      </div>
    </div>
  );
}
export function Layout({ children }: { children: ReactNode }) {
  const path = useLocation({ select: (s) => s.pathname });
  const current = navigation.find((n) => n.to === path);
  const [open, setOpen] = useState(false);
  const [popup, setPopup] = useState("");
  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <Logo />
        <div className="nav-label">WORKSPACE</div>
        <nav>
          {navigation.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className={`nav-link ${path === n.to ? "active" : ""}`}
              onClick={() => setOpen(false)}
            >
              <n.icon />
              <span>{n.label}</span>
              {path === n.to && <ChevronRight className="ml-auto" />}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="notice mx-2 mb-0">
            <ShieldCheck size={19} />
            <strong>
              Everyday services.
              <br />
              Smarter operations.
            </strong>
            <span className="text-[10px]">Built for a better-connected Karachi.</span>
          </div>
          <div className="workspace">
            <div className="workspace-icon">
              <MapPin size={17} />
            </div>
            <div>
              <p>Karachi Workspace</p>
              <small>Service Operations</small>
            </div>
            <ChevronsUpDown size={13} className="ml-auto text-muted-foreground" />
          </div>
          <div className="px-3 text-[9px] text-muted-foreground">SAHULAT © 2026</div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <Button
              variant="ghost"
              size="icon"
              className="mobile-menu"
              aria-label="Toggle navigation"
              onClick={() => setOpen(!open)}
            >
              <Menu />
            </Button>
            <span>Workspace</span>
            <ChevronRight size={12} />
            <span className="text-foreground">{current?.label || "Overview"}</span>
          </div>
          <div className="top-controls">
            <span className="online">Workspace ready</span>
            <Button variant="ghost" size="icon" aria-label="Search providers" asChild>
              <Link to="/providers">
                <Search />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Notifications"
              onClick={() => setPopup((p) => (p === "notifications" ? "" : "notifications"))}
            >
              <Bell />
            </Button>
            <span className="divider" />
            <Button
              variant="ghost"
              onClick={() => setPopup((p) => (p === "profile" ? "" : "profile"))}
              aria-label="Workspace profile"
            >
              <span className="avatar">SO</span>
              <span className="profile-name text-[11px]">Operations</span>
              <ChevronDown size={12} />
            </Button>
          </div>
          {popup && (
            <div className="popover-panel">
              <h3>{popup === "notifications" ? "Notifications" : "Karachi Workspace"}</h3>
              <p>
                {popup === "notifications"
                  ? "You’re all caught up. No new notifications."
                  : "Service operations · Session workspace"}
              </p>
              <Button variant="ghost" size="sm" onClick={() => setPopup("")}>
                Close
              </Button>
            </div>
          )}
        </header>
        <main className="content page-enter" key={path}>
          {children}
          <footer className="footer">
            <span>Everyday Services. Smarter Operations.</span>
            <span>
              Saylani IT · FemHack 2026 <span className="ml-3 text-lavender">SAHULAT</span>
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}
export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} · SAHULAT` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} · SAHULAT` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
