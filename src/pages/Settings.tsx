import { useEffect, useState } from "react";
import { PageHeader } from "@/components/vocab";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useCurrencyStore, useRoleStore, usePeriodStore } from "@/lib/stores";
import { FX_RATES } from "@/lib/fx";
import { PEOPLE } from "@/data/people";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { AppRole, CurrencyCode } from "@/types";
import {
  Settings as SettingsIcon,
  Building2,
  Coins,
  Gauge,
  Users,
  Sun,
  Moon,
  Check,
} from "lucide-react";
import type { ReactNode } from "react";

const CCYS: CurrencyCode[] = ["USD", "EUR", "GBP"];
const ROLES: AppRole[] = [
  "GL Accountant",
  "Intercompany",
  "Consolidation",
  "Financial Reporting Manager",
  "Tax Director",
  "Internal Audit",
  "External Auditor",
];

function SectionTitle({
  icon,
  children,
}: {
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <CardHeader className="border-b border-border/70 py-2.5">
      <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <span className="text-foreground">{icon}</span>
        {children}
      </CardTitle>
    </CardHeader>
  );
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  );
}

export function Settings() {
  const { ccy, setCcy } = useCurrencyStore();
  const { role, setRole } = useRoleStore();
  const { period, wd } = usePeriodStore();

  const [dark, setDark] = useState(
    () =>
      typeof document !== "undefined" &&
      document.documentElement.classList.contains("dark")
  );
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  const [groupMat, setGroupMat] = useState("5000000");
  const [segMat, setSegMat] = useState("1000000");
  const [autoMat, setAutoMat] = useState("250000");

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings"
        description="Workspace, currency, materiality and access preferences. Changes apply to this session."
        icon={<SettingsIcon className="h-5 w-5" />}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Org profile */}
        <Card>
          <SectionTitle icon={<Building2 className="h-4 w-4" />}>
            Organization Profile
          </SectionTitle>
          <div className="divide-y divide-border/60 p-4">
            <Field label="Entity" value="Continental Group" />
            <Field label="Fiscal year" value="FY26" />
            <Field label="Current period" value={`${period} · WD+${wd}`} />
            <Field label="Base currency" value="USD" />
            <Field
              label="Reporting frameworks"
              value={
                <span className="flex gap-1">
                  <Badge variant="outline">IFRS</Badge>
                  <Badge variant="outline">ESRS</Badge>
                  <Badge variant="outline">Local GAAP</Badge>
                </span>
              }
            />
            <Field label="Legal entities" value="214" />
          </div>
        </Card>

        {/* Currency defaults */}
        <Card>
          <SectionTitle icon={<Coins className="h-4 w-4" />}>
            Currency Defaults
          </SectionTitle>
          <div className="p-4">
            <div className="text-xs font-medium">Default presentation currency</div>
            <p className="mt-0.5 text-2xs text-muted-foreground">
              Group figures re-translate live; entity functional figures stay fixed.
            </p>
            <div className="mt-2 flex items-center gap-2">
              {CCYS.map((c) => (
                <button
                  key={c}
                  onClick={() => setCcy(c)}
                  className={cn(
                    "rounded-md border px-3 py-1.5 text-sm font-medium transition-colors",
                    ccy === c
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="mt-4 text-xs font-medium">Seed FX mid-rates (USD →)</div>
            <div className="mt-1.5 divide-y divide-border/60">
              {CCYS.map((c) => (
                <div
                  key={c}
                  className="flex items-center justify-between py-1.5 text-sm"
                >
                  <span className="text-muted-foreground">USD / {c}</span>
                  <span className="font-medium tnum">{FX_RATES[c].toFixed(4)}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Materiality thresholds */}
        <Card>
          <SectionTitle icon={<Gauge className="h-4 w-4" />}>
            Materiality Thresholds
          </SectionTitle>
          <div className="space-y-3 p-4">
            {[
              { label: "Group materiality (USD)", value: groupMat, set: setGroupMat },
              { label: "Segment materiality (USD)", value: segMat, set: setSegMat },
              {
                label: "Agent auto-apply threshold (USD)",
                value: autoMat,
                set: setAutoMat,
              },
            ].map((m) => (
              <div key={m.label}>
                <label className="text-xs font-medium">{m.label}</label>
                <Input
                  value={m.value}
                  onChange={(e) => m.set(e.target.value)}
                  inputMode="numeric"
                  className="mt-1"
                />
              </div>
            ))}
            <Button
              size="sm"
              onClick={() =>
                toast("Thresholds saved", {
                  description: "Materiality thresholds updated for this session.",
                  tone: "ok",
                })
              }
            >
              <Check className="h-3.5 w-3.5" />
              Save thresholds
            </Button>
          </div>
        </Card>

        {/* Appearance */}
        <Card>
          <SectionTitle icon={dark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}>
            Appearance
          </SectionTitle>
          <div className="p-4">
            <div className="text-xs font-medium">Theme</div>
            <p className="mt-0.5 text-2xs text-muted-foreground">
              Light is the default. Dark mode is calm and information-dense too.
            </p>
            <div className="mt-2 flex items-center rounded-md border border-input bg-background p-0.5">
              <button
                onClick={() => setDark(false)}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors",
                  !dark
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Sun className="h-3.5 w-3.5" />
                Light
              </button>
              <button
                onClick={() => setDark(true)}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors",
                  dark
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Moon className="h-3.5 w-3.5" />
                Dark
              </button>
            </div>
          </div>
        </Card>
      </div>

      {/* Role management */}
      <Card>
        <SectionTitle icon={<Users className="h-4 w-4" />}>
          Role Management
        </SectionTitle>
        <div className="p-4">
          <div className="text-xs font-medium">Active role</div>
          <p className="mt-0.5 text-2xs text-muted-foreground">
            Re-scopes My Close Queue and role-aware surfaces (also in the top bar).
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {ROLES.map((r) => (
              <button
                key={r}
                onClick={() => setRole(r)}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                  role === r
                    ? "border-primary/30 bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {PEOPLE.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-2.5 rounded-md border border-border/70 px-2.5 py-1.5"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-2xs font-semibold">
                  {p.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium">{p.name}</div>
                  <div className="truncate text-2xs text-muted-foreground">
                    {p.title}
                  </div>
                </div>
                {p.external && <Badge variant="info">External</Badge>}
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
