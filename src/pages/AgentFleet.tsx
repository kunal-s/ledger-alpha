import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  PageHeader,
  KpiTile,
  StatusChip,
  ConfidenceChip,
} from "@/components/vocab";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  MaturityBadge,
  ModelChip,
  maturityRank,
} from "@/components/agents/AgentBits";
import { AGENTS } from "@/data/agents";
import { fmtInt, fmtPct } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AgentMaturity } from "@/types";
import {
  Bot,
  LayoutGrid,
  Rows3,
  ArrowRight,
  Activity,
  ShieldCheck,
  GitFork,
} from "lucide-react";

const MATURITIES: (AgentMaturity | "All")[] = [
  "All",
  "Production",
  "Piloting",
  "Early",
];

export function AgentFleet() {
  const navigate = useNavigate();
  const [view, setView] = useState<"cards" | "table">("cards");
  const [maturity, setMaturity] = useState<AgentMaturity | "All">("All");
  const [klass, setKlass] = useState<string>("All");

  const classes = useMemo(
    () => ["All", ...Array.from(new Set(AGENTS.map((a) => a.domain)))],
    []
  );

  const agents = useMemo(
    () =>
      AGENTS.filter(
        (a) =>
          (maturity === "All" || a.maturity === maturity) &&
          (klass === "All" || a.domain === klass)
      ).sort(
        (a, b) =>
          maturityRank(a.maturity) - maturityRank(b.maturity) ||
          b.actionsToday - a.actionsToday
      ),
    [maturity, klass]
  );

  const fleet = useMemo(() => {
    const production = AGENTS.filter((a) => a.maturity === "Production").length;
    const actions = AGENTS.reduce((s, a) => s + a.actionsToday, 0);
    const avgConf =
      AGENTS.reduce((s, a) => s + a.confidenceAvg, 0) / AGENTS.length;
    const avgOverride =
      AGENTS.reduce((s, a) => s + a.humanOverrideRate, 0) / AGENTS.length;
    return { production, actions, avgConf, avgOverride };
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Agent Fleet"
        description="Nine specialized agents spanning the record-to-report close — each a governed user with a maturity level, an autonomy scope and a human-override rate."
        icon={<Bot className="h-5 w-5" />}
        actions={
          <div className="flex items-center rounded-md border border-input bg-background p-0.5">
            <button
              onClick={() => setView("cards")}
              className={cn(
                "flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors",
                view === "cards"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Cards
            </button>
            <button
              onClick={() => setView("table")}
              className={cn(
                "flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors",
                view === "table"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Rows3 className="h-3.5 w-3.5" />
              Table
            </button>
          </div>
        }
      />

      {/* Fleet stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="Agents Deployed"
          value={fmtInt(AGENTS.length)}
          sublabel={`${fleet.production} in production`}
          accent="info"
          icon={<Bot className="h-4 w-4" />}
        />
        <KpiTile
          label="Actions Today"
          value={fmtInt(fleet.actions)}
          accent="info"
          icon={<Activity className="h-4 w-4" />}
        />
        <KpiTile
          label="Avg Confidence"
          value={fmtPct(fleet.avgConf)}
          accent="ok"
          icon={<ShieldCheck className="h-4 w-4" />}
        />
        <KpiTile
          label="Avg Override Rate"
          value={fmtPct(fleet.avgOverride)}
          sublabel="human corrections"
          accent="warn"
          icon={<GitFork className="h-4 w-4" />}
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-md border border-input bg-background p-0.5">
          {MATURITIES.map((m) => (
            <button
              key={m}
              onClick={() => setMaturity(m)}
              className={cn(
                "rounded px-2.5 py-1 text-xs font-medium transition-colors",
                maturity === m
                  ? "bg-secondary text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {m}
            </button>
          ))}
        </div>
        <Select value={klass} onValueChange={setKlass}>
          <SelectTrigger className="h-8 w-52">
            <SelectValue placeholder="Class" />
          </SelectTrigger>
          <SelectContent>
            {classes.map((c) => (
              <SelectItem key={c} value={c}>
                {c === "All" ? "All classes" : c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-2xs text-muted-foreground">
          {agents.length} of {AGENTS.length} agents
        </span>
      </div>

      {/* Roster */}
      {view === "cards" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {agents.map((a) => (
            <Card
              key={a.id}
              onClick={() => navigate(`/agents/${a.id}`)}
              className="group cursor-pointer p-4 transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-info-subtle text-info-foreground">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-semibold">
                      {a.name}
                      <span className="font-mono text-2xs font-normal text-muted-foreground">
                        {a.id}
                      </span>
                    </div>
                    <div className="text-2xs text-muted-foreground">
                      {a.domain}
                    </div>
                  </div>
                </div>
                <StatusChip status={a.status} />
              </div>

              <div className="mt-3 flex items-center gap-2">
                <MaturityBadge maturity={a.maturity} />
                <ModelChip model={a.model} />
              </div>

              <p className="mt-3 line-clamp-2 h-8 text-xs text-muted-foreground">
                {a.scope}
              </p>

              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border/70 pt-3">
                <div>
                  <div className="text-2xs uppercase tracking-wide text-muted-foreground">
                    Actions
                  </div>
                  <div className="text-sm font-semibold tnum">
                    {fmtInt(a.actionsToday)}
                  </div>
                </div>
                <div>
                  <div className="text-2xs uppercase tracking-wide text-muted-foreground">
                    Confidence
                  </div>
                  <div className="mt-0.5">
                    <ConfidenceChip score={a.confidenceAvg} showIcon={false} />
                  </div>
                </div>
                <div>
                  <div className="text-2xs uppercase tracking-wide text-muted-foreground">
                    Override
                  </div>
                  <div className="text-sm font-semibold tnum text-warn-foreground">
                    {fmtPct(a.humanOverrideRate)}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-end text-2xs font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                View agent
                <ArrowRight className="ml-1 h-3 w-3" />
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Agent</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Maturity</TableHead>
                <TableHead>Model</TableHead>
                <TableHead className="text-right">Actions today</TableHead>
                <TableHead className="text-right">Confidence</TableHead>
                <TableHead className="text-right">Override</TableHead>
                <TableHead>Scope</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {agents.map((a) => (
                <TableRow
                  key={a.id}
                  className="cursor-pointer"
                  onClick={() => navigate(`/agents/${a.id}`)}
                >
                  <TableCell>
                    <div className="font-medium">{a.name}</div>
                    <div className="font-mono text-2xs text-muted-foreground">
                      {a.id}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {a.domain}
                  </TableCell>
                  <TableCell>
                    <MaturityBadge maturity={a.maturity} />
                  </TableCell>
                  <TableCell>
                    <ModelChip model={a.model} />
                  </TableCell>
                  <TableCell className="text-right tnum">
                    {fmtInt(a.actionsToday)}
                  </TableCell>
                  <TableCell className="text-right">
                    <ConfidenceChip score={a.confidenceAvg} showIcon={false} />
                  </TableCell>
                  <TableCell className="text-right tnum text-warn-foreground">
                    {fmtPct(a.humanOverrideRate)}
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                    {a.scope}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
