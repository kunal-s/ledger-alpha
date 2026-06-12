import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {
  useCurrencyStore,
  useRoleStore,
  usePeriodStore,
} from "@/lib/stores";
import type { AppRole, CurrencyCode } from "@/types";
import { PRIMARY_PERSON } from "@/data/people";
import { cn } from "@/lib/utils";
import {
  Search,
  Building2,
  ChevronDown,
  Bell,
  CalendarClock,
  Check,
  Sparkles,
} from "lucide-react";
import { toast } from "@/lib/toast";
import { useCopilotStore } from "@/lib/copilotStore";

const CURRENCIES: CurrencyCode[] = ["USD", "EUR", "GBP"];

const ROLES: AppRole[] = [
  "GL Accountant",
  "Intercompany",
  "Consolidation",
  "Financial Reporting Manager",
  "Tax Director",
  "Internal Audit",
  "External Auditor",
];

const ENTITIES_TOP = [
  "Continental Group",
  "CPL Ports & Logistics",
  "CEP Energy & Power",
  "CIN Infrastructure",
  "CMT Materials",
  "CCN Consumer",
  "CRE Renewables",
];

export function TopBar() {
  const { ccy, setCcy } = useCurrencyStore();
  const { role, setRole } = useRoleStore();
  const { period, wd } = usePeriodStore();
  const toggleCopilot = useCopilotStore((s) => s.toggle);

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-card px-4">
      {/* Entity switcher */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 gap-2 px-2 font-medium">
            <Building2 className="h-4 w-4 text-muted-foreground" />
            Continental Group
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-60">
          <DropdownMenuLabel>Reporting Entity</DropdownMenuLabel>
          {ENTITIES_TOP.map((e, i) => (
            <DropdownMenuItem
              key={e}
              onClick={() =>
                toast("Entity scope changed", {
                  description: `Now viewing ${e}.`,
                  tone: "info",
                })
              }
            >
              {i === 0 && <Check className="h-3.5 w-3.5 text-primary" />}
              <span className={cn(i !== 0 && "pl-[1.375rem]")}>{e}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* ⌘K command bar (UI only) */}
      <button
        onClick={() =>
          toast("Command bar", {
            description: "Search is a UI placeholder in this demo build.",
          })
        }
        className="group flex h-8 w-72 items-center gap-2 rounded-md border border-input bg-background px-2.5 text-sm text-muted-foreground transition-colors hover:border-ring/40"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="flex-1 text-left">Search entities, JE, agents…</span>
        <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-2xs font-medium">
          ⌘K
        </kbd>
      </button>

      {/* Ask LedgerAlpha copilot (⌘J) */}
      <button
        onClick={toggleCopilot}
        className="group flex h-8 items-center gap-2 rounded-md border border-input bg-background px-2.5 text-sm font-medium text-foreground transition-colors hover:border-ring/40"
      >
        <Sparkles className="h-3.5 w-3.5 text-primary" />
        <span className="hidden lg:inline">Ask LedgerAlpha</span>
        <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-2xs font-medium">
          ⌘J
        </kbd>
      </button>

      <div className="flex-1" />

      {/* Currency switcher */}
      <div className="flex items-center rounded-md border border-input bg-background p-0.5">
        {CURRENCIES.map((c) => (
          <button
            key={c}
            onClick={() => setCcy(c)}
            className={cn(
              "rounded px-2 py-1 text-xs font-medium transition-colors",
              ccy === c
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Period chip */}
      <div className="flex items-center gap-1.5 rounded-md bg-secondary px-2.5 py-1.5 text-xs font-medium text-secondary-foreground">
        <CalendarClock className="h-3.5 w-3.5 text-muted-foreground" />
        {period} · WD+{wd}
      </div>

      {/* Role switcher */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 gap-2 px-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-2xs font-semibold text-primary">
              HV
            </span>
            <div className="hidden text-left leading-none lg:block">
              <div className="text-xs font-medium">{PRIMARY_PERSON.name}</div>
              <div className="mt-0.5 text-2xs text-muted-foreground">{role}</div>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>Acting as role</DropdownMenuLabel>
          {ROLES.map((r) => (
            <DropdownMenuItem key={r} onClick={() => setRole(r)}>
              {role === r ? (
                <Check className="h-3.5 w-3.5 text-primary" />
              ) : (
                <span className="w-3.5" />
              )}
              {r}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() =>
              toast("Signed in", {
                description: `${PRIMARY_PERSON.name} · ${PRIMARY_PERSON.title}`,
              })
            }
          >
            <span className="w-3.5" />
            {PRIMARY_PERSON.title}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Notifications */}
      <button
        onClick={() =>
          toast("3 new notifications", {
            description: "2 escalations · 1 certification ready for sign-off.",
            tone: "warn",
          })
        }
        className="relative flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <Bell className="h-4 w-4" />
        <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-danger" />
      </button>
    </header>
  );
}
