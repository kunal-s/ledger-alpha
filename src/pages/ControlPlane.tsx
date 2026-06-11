import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import {
  PageHeader,
  KpiTile,
  StatusChip,
  ConfidenceChip,
} from "@/components/vocab";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { MaterialityBadge } from "@/components/control/MaterialityBadge";
import {
  CONTROL_ACTIONS,
  CONTROL_STATS,
  makeLiveAction,
  type ControlAction,
  type MaterialityBand,
} from "@/data/controlPlane";
import { AGENTS } from "@/data/agents";
import { fmtMoney, fmtInt } from "@/lib/format";
import { useCurrencyStore } from "@/lib/stores";
import { cn } from "@/lib/utils";
import {
  ShieldCheck,
  Bot,
  ArrowRight,
  Check,
  X,
  Search,
  Activity,
  Lock,
} from "lucide-react";

const BANDS: (MaterialityBand | "All")[] = ["All", "Below", "At", "Above"];
const MAX_ROWS = 60;

export function ControlPlane() {
  const navigate = useNavigate();
  const { ccy } = useCurrencyStore();

  const [rows, setRows] = useState<ControlAction[]>(() =>
    CONTROL_ACTIONS.slice(0, 44)
  );
  const [agent, setAgent] = useState("All");
  const [band, setBand] = useState<MaterialityBand | "All">("All");
  const [q, setQ] = useState("");
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  // Subtle interval-driven append (demo "live" feed — motion only).
  useEffect(() => {
    const t = setInterval(() => {
      if (pausedRef.current) return;
      const clock = format(new Date(), "h:mm:ss a");
      setRows((prev) => [makeLiveAction(clock), ...prev].slice(0, MAX_ROWS));
    }, 4200);
    return () => clearInterval(t);
  }, []);

  const filtered = useMemo(
    () =>
      rows.filter(
        (r) =>
          (agent === "All" || r.agentId === agent) &&
          (band === "All" || r.materialityBand === band) &&
          (q === "" ||
            r.id.toLowerCase().includes(q.toLowerCase()) ||
            r.entityId.toLowerCase().includes(q.toLowerCase()) ||
            r.targetSystem.toLowerCase().includes(q.toLowerCase()))
      ),
    [rows, agent, band, q]
  );

  return (
    <div className="space-y-5">
      {/* Hero thesis */}
      <div className="relative overflow-hidden rounded-xl border border-border bg-card p-5 before:absolute before:left-0 before:top-0 before:h-full before:w-1 before:bg-primary before:content-['']">
        <div className="flex items-center gap-2 text-2xs font-semibold uppercase tracking-wider text-primary">
          <ShieldCheck className="h-3.5 w-3.5" />
          Control Plane · Glass Box
        </div>
        <p className="mt-2 max-w-4xl text-lg font-medium leading-snug tracking-tight text-foreground">
          LedgerAlpha is the one trusted layer above your ERPs where the whole
          close is unified, automated by agents, and provable to an auditor —
          line by line, back to source.
        </p>
      </div>

      <PageHeader
        title="Agent Action Log"
        description="Every agent action is logged before-and-after, authorized, scored for materiality, and reconstructable for the auditor."
        icon={<Activity className="h-5 w-5" />}
        actions={
          <button
            onClick={() => setPaused((p) => !p)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors",
              paused
                ? "border-border bg-card text-muted-foreground"
                : "border-ok/30 bg-ok-subtle text-ok-foreground"
            )}
          >
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                paused ? "bg-muted-foreground" : "animate-pulse-soft bg-ok"
              )}
            />
            {paused ? "Paused" : "Live"}
          </button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="Actions Today"
          value={fmtInt(CONTROL_STATS.today)}
          accent="info"
          icon={<Activity className="h-4 w-4" />}
        />
        <KpiTile
          label="Autonomous"
          value={`${((CONTROL_STATS.autonomous / CONTROL_STATS.logged) * 100).toFixed(1)}%`}
          sublabel="no human action"
          accent="ok"
          icon={<Bot className="h-4 w-4" />}
        />
        <KpiTile
          label="Reversible"
          value={`${((CONTROL_STATS.reversible / CONTROL_STATS.logged) * 100).toFixed(1)}%`}
          sublabel="can be unwound"
          accent="ok"
        />
        <KpiTile
          label="Above Threshold"
          value={fmtInt(CONTROL_STATS.above)}
          sublabel="four-eyes required"
          accent="warn"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search action, entity, system…"
            className="h-8 w-60 pl-8"
          />
        </div>
        <Select value={agent} onValueChange={setAgent}>
          <SelectTrigger className="h-8 w-48">
            <SelectValue placeholder="Agent" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All agents</SelectItem>
            {AGENTS.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.fullName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex items-center rounded-md border border-input bg-background p-0.5">
          {BANDS.map((b) => (
            <button
              key={b}
              onClick={() => setBand(b)}
              className={cn(
                "rounded px-2.5 py-1 text-xs font-medium transition-colors",
                band === b
                  ? "bg-secondary text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {b}
            </button>
          ))}
        </div>
        <span className="text-2xs text-muted-foreground">
          {filtered.length} actions shown
        </span>
      </div>

      {/* Live action log */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Agent · Action</TableHead>
              <TableHead>Target</TableHead>
              <TableHead>Before → After</TableHead>
              <TableHead>Auth by</TableHead>
              <TableHead>Materiality</TableHead>
              <TableHead className="text-center">Rev.</TableHead>
              <TableHead className="text-right">Time</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((r) => (
              <TableRow
                key={r.id}
                className={cn(
                  "cursor-pointer",
                  r.live && "animate-in fade-in slide-in-from-top-1"
                )}
                onClick={() => navigate(`/control/action/${r.id}`)}
              >
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded bg-info-subtle text-info-foreground">
                      <Bot className="h-3 w-3" />
                    </span>
                    <div>
                      <div className="text-xs font-medium">{r.action}</div>
                      <div className="font-mono text-2xs text-muted-foreground">
                        {r.agentId} · {r.entityId}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-2xs text-muted-foreground">
                  {r.targetSystem}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5 text-2xs">
                    <span className="rounded bg-secondary px-1.5 py-0.5 text-muted-foreground">
                      {r.beforeState}
                    </span>
                    <ArrowRight className="h-3 w-3 text-muted-foreground" />
                    <span className="rounded bg-ok-subtle px-1.5 py-0.5 text-ok-foreground">
                      {r.afterState}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  {r.authByHuman ? (
                    <span className="text-2xs font-medium">{r.authBy}</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-2xs text-muted-foreground">
                      <Lock className="h-3 w-3" />
                      {r.authBy}
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5">
                    <MaterialityBadge band={r.materialityBand} />
                    <span className="tnum text-2xs text-muted-foreground">
                      {fmtMoney(r.materialityUSD, ccy)}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-center">
                  {r.reversible ? (
                    <Check className="mx-auto h-3.5 w-3.5 text-ok-foreground" />
                  ) : (
                    <X className="mx-auto h-3.5 w-3.5 text-muted-foreground" />
                  )}
                </TableCell>
                <TableCell className="text-right text-2xs tabular-nums text-muted-foreground">
                  {r.live ? (
                    <span className="text-ok-foreground">{r.timeLabel}</span>
                  ) : (
                    `${r.dateLabel} · ${r.timeLabel}`
                  )}
                </TableCell>
                <TableCell>
                  <ConfidenceChip score={r.confidence} showIcon={false} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
