import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { NAV_TOP, NAV_GROUPS, NAV_BOTTOM, type NavItem } from "@/lib/nav";
import { Hexagon } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useRoleStore } from "@/lib/stores";
import { ROLE_QUEUE_COUNTS } from "@/data/queue";

function NavRow({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.to === "/"}
      className={cn(
        "group flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors",
        active
          ? "bg-primary/10 font-medium text-primary"
          : "text-slate-600 hover:bg-accent hover:text-foreground"
      )}
    >
      <Icon
        className={cn(
          "h-4 w-4 shrink-0",
          active ? "text-primary" : "text-slate-400 group-hover:text-slate-600"
        )}
      />
      <span className="flex-1 truncate">{item.label}</span>
      {item.badge != null && (
        <span
          className={cn(
            "rounded-full px-1.5 py-0.5 text-2xs font-semibold tnum",
            active
              ? "bg-primary text-primary-foreground"
              : "bg-secondary text-muted-foreground"
          )}
        >
          {item.badge}
        </span>
      )}
    </NavLink>
  );
}

export function Sidebar() {
  const { pathname } = useLocation();
  const role = useRoleStore((s) => s.role);

  // Longest-prefix active match so /agents/studio doesn't also light /agents.
  const isActive = (to: string) => {
    if (to === "/") return pathname === "/";
    // Find the most specific matching nav item.
    return pathname === to || pathname.startsWith(to + "/")
      ? !hasMoreSpecific(to, pathname)
      : false;
  };

  const allTos = [
    ...NAV_TOP,
    ...NAV_GROUPS.flatMap((g) => g.items),
    ...NAV_BOTTOM,
  ].map((i) => i.to);

  function hasMoreSpecific(to: string, path: string) {
    return allTos.some(
      (other) =>
        other !== to &&
        other.length > to.length &&
        (path === other || path.startsWith(other + "/")) &&
        other.startsWith(to)
    );
  }

  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-border bg-card">
      {/* Brand */}
      <div className="flex h-14 items-center gap-2 border-b border-border px-4">
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Hexagon className="h-4 w-4" fill="currentColor" />
        </div>
        <div className="leading-none">
          <div className="text-sm font-semibold tracking-tight">LedgerAlpha</div>
          <div className="mt-0.5 text-2xs text-muted-foreground">
            Continental Group
          </div>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <nav className="flex flex-col gap-0.5 p-2.5">
          {/* Pinned top — no header */}
          {NAV_TOP.map((item) => (
            <NavRow
              key={item.to}
              item={
                item.to === "/queue"
                  ? { ...item, badge: ROLE_QUEUE_COUNTS[role] ?? item.badge }
                  : item
              }
              active={isActive(item.to)}
            />
          ))}

          {NAV_GROUPS.map((group) => (
            <div key={group.header} className="mt-3">
              <div className="px-2.5 pb-1 text-2xs font-semibold uppercase tracking-wider text-slate-400">
                {group.header}
              </div>
              <div className="flex flex-col gap-0.5">
                {group.items.map((item) => (
                  <NavRow key={item.to} item={item} active={isActive(item.to)} />
                ))}
              </div>
            </div>
          ))}
        </nav>
      </ScrollArea>

      {/* Pinned bottom */}
      <div className="flex flex-col gap-0.5 border-t border-border p-2.5">
        {NAV_BOTTOM.map((item) => (
          <NavRow key={item.to} item={item} active={isActive(item.to)} />
        ))}
      </div>
    </aside>
  );
}
