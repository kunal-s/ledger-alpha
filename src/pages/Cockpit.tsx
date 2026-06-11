import { useNavigate } from "react-router-dom";
import {
  PageHeader,
  KpiTile,
  StatusChip,
  SeverityBadge,
} from "@/components/vocab";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import {
  PHASES,
  CRITICAL_PATH,
  CLOSE_TIMELINE,
  CLOSE_STATS,
  BLOCKERS,
  type ClosePhase,
} from "@/data/closePlan";
import { agentsById } from "@/data/agents";
import { personName } from "@/data/people";
import { usePeriodStore } from "@/lib/stores";
import { cn } from "@/lib/utils";
import {
  ClipboardCheck,
  Bot,
  User,
  ChevronRight,
  Zap,
  TimerReset,
  CalendarClock,
  AlertTriangle,
  GitBranch,
} from "lucide-react";
import type { ReactNode } from "react";

const STATUS_BAR: Record<string, { bar: string; fill: string }> = {
  certified: { bar: "bg-ok-subtle", fill: "bg-ok" },
  review: { bar: "bg-info-subtle", fill: "bg-info" },
  "in-progress": { bar: "bg-primary/10", fill: "bg-primary" },
  blocked: { bar: "bg-danger-subtle", fill: "bg-danger" },
  "not-started": { bar: "bg-secondary", fill: "bg-muted-foreground/40" },
};

const { wdMin, wdMax } = CLOSE_TIMELINE;
const SPAN = wdMax - wdMin + 1;
const pctLeft = (wd: number) => ((wd - wdMin) / SPAN) * 100;

function SectionTitle({
  icon,
  children,
  action,
}: {
  icon?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
      <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {icon && <span className="text-foreground">{icon}</span>}
        {children}
      </CardTitle>
      {action}
    </CardHeader>
  );
}

function PhaseRow({
  phase,
  onClick,
}: {
  phase: ClosePhase;
  onClick: () => void;
}) {
  const lead = phase.leadAgentId ? agentsById[phase.leadAgentId] : undefined;
  const sb = STATUS_BAR[phase.status];
  const left = pctLeft(phase.wdStart);
  const width = ((phase.wdEnd - phase.wdStart + 1) / SPAN) * 100;
  const isConsolidation = phase.id === "I";

  return (
    <button
      onClick={onClick}
      className={cn(
        "group grid w-full grid-cols-[260px_1fr] items-stretch border-b border-border/60 text-left transition-colors hover:bg-accent/40",
        phase.critical && "bg-danger-subtle/20"
      )}
    >
      {/* Label */}
      <div
        className={cn(
          "flex items-center gap-2.5 px-3 py-2.5",
          phase.critical && "border-l-2 border-danger"
        )}
      >
        <span
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold",
            phase.critical
              ? "bg-danger/10 text-danger-foreground"
              : "bg-secondary text-foreground"
          )}
        >
          {phase.id}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-sm font-medium leading-tight">
            <span className="truncate">{phase.name}</span>
            {phase.critical && (
              <span className="shrink-0 rounded bg-danger/10 px-1 py-px text-[9px] font-semibold uppercase tracking-wide text-danger-foreground">
                Critical
              </span>
            )}
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-2xs text-muted-foreground">
            {lead ? (
              <span className="inline-flex items-center gap-1">
                <Bot className="h-3 w-3 text-info" />
                {lead.id}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <User className="h-3 w-3" />
                Human-led
              </span>
            )}
            · {phase.total} tasks
          </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
      </div>

      {/* Timeline track */}
      <div className="relative my-1 mr-3">
        {/* gridlines */}
        <div className="absolute inset-0 grid grid-cols-6">
          {Array.from({ length: SPAN }).map((_, i) => (
            <div key={i} className="border-l border-border/40" />
          ))}
        </div>
        {/* now marker */}
        <div
          className="absolute top-0 z-10 h-full w-px bg-primary/50"
          style={{ left: `${pctLeft(CLOSE_TIMELINE.currentWd)}%` }}
        />
        {/* bar */}
        <div
          className={cn(
            "absolute top-1/2 flex h-6 -translate-y-1/2 items-center overflow-hidden rounded-md",
            sb.bar,
            phase.status === "blocked" && "ring-1 ring-danger/40"
          )}
          style={{ left: `${left}%`, width: `${width}%` }}
        >
          <div
            className={cn("h-full opacity-80", sb.fill)}
            style={{ width: `${Math.max(4, phase.progress * 100)}%` }}
          />
          <span className="absolute left-2 flex items-center gap-1 text-2xs font-medium text-foreground">
            {isConsolidation && (
              <span className="flex items-center gap-1 rounded bg-info px-1 py-px text-[9px] font-semibold text-info-foreground">
                <span className="h-1 w-1 animate-pulse-soft rounded-full bg-info-foreground" />
                CN-01 running
              </span>
            )}
            {Math.round(phase.progress * 100)}%
          </span>
        </div>
      </div>
    </button>
  );
}

export function Cockpit() {
  const navigate = useNavigate();
  const { wd } = usePeriodStore();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Close Cockpit"
        description="One task graph for the whole P06 close — humans and agents run the same plan on one calendar. The critical path is highlighted."
        icon={<ClipboardCheck className="h-5 w-5" />}
        badge={
          <span className="inline-flex items-center gap-1 rounded-md bg-warn-subtle px-2 py-0.5 text-2xs font-semibold text-warn-foreground">
            <CalendarClock className="h-3 w-3" />
            WD+{wd}
          </span>
        }
      />

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="Days to Close"
          value={CLOSE_TIMELINE.actual.toFixed(1)}
          unit="days"
          sublabel={`target ${CLOSE_TIMELINE.target.toFixed(1)}`}
          accent="warn"
          icon={<TimerReset className="h-4 w-4" />}
        />
        <KpiTile
          label="Phases"
          value={`${CLOSE_STATS.phases}`}
          sublabel={`${PHASES.filter((p) => p.status === "certified" || p.status === "review").length} near done`}
          accent="info"
        />
        <KpiTile
          label="Open Tasks"
          value={`${CLOSE_STATS.tasks - PHASES.reduce((s, p) => s + p.done, 0)}`}
          sublabel={`of ${CLOSE_STATS.tasks}`}
          accent="info"
        />
        <KpiTile
          label="Blocked"
          value={`${CLOSE_STATS.blocked}`}
          sublabel={`${CLOSE_STATS.onCriticalPath} on critical path`}
          accent="danger"
          icon={<AlertTriangle className="h-4 w-4" />}
        />
      </div>

      {/* Phase rail / Gantt */}
      <Card className="overflow-hidden">
        <SectionTitle
          icon={<ClipboardCheck className="h-4 w-4" />}
          action={
            <div className="flex items-center gap-3 text-2xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-danger" /> Critical path
              </span>
              <span className="flex items-center gap-1">
                <span className="h-3 w-px bg-primary/60" /> Now (WD+{wd})
              </span>
            </div>
          }
        >
          Phase Rail · Working-day Timeline
        </SectionTitle>

        {/* WD header */}
        <div className="grid grid-cols-[260px_1fr] border-b border-border/60 bg-muted/30">
          <div className="px-3 py-1.5 text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
            Phase
          </div>
          <div className="relative mr-3 grid grid-cols-6">
            {Array.from({ length: SPAN }).map((_, i) => (
              <div
                key={i}
                className="border-l border-border/40 px-2 py-1.5 text-2xs font-medium text-muted-foreground"
              >
                WD{wdMin + i}
              </div>
            ))}
            <div
              className="absolute top-0 h-full w-px bg-warn/60"
              style={{ left: `${pctLeft(CLOSE_TIMELINE.target)}%` }}
              title="Target 4.5 WD"
            />
          </div>
        </div>

        {/* Phase rows A–L */}
        {PHASES.map((p) => (
          <PhaseRow
            key={p.id}
            phase={p}
            onClick={() => navigate(`/cockpit/phase/${p.id}`)}
          />
        ))}
      </Card>

      {/* Critical path + blockers */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <SectionTitle icon={<GitBranch className="h-4 w-4 text-danger" />}>
            Critical Path
          </SectionTitle>
          <div className="flex flex-wrap items-center gap-1.5 p-4">
            {CRITICAL_PATH.map((id, i) => {
              const p = PHASES.find((x) => x.id === id)!;
              return (
                <span key={id} className="flex items-center gap-1.5">
                  <button
                    onClick={() => navigate(`/cockpit/phase/${id}`)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition-colors hover:bg-accent",
                      p.status === "blocked"
                        ? "border-danger/40 bg-danger-subtle text-danger-foreground"
                        : p.status === "certified"
                        ? "border-ok/40 bg-ok-subtle text-ok-foreground"
                        : "border-border bg-card"
                    )}
                  >
                    <span className="font-bold">{id}</span>
                    {p.name}
                  </button>
                  {i < CRITICAL_PATH.length - 1 && (
                    <ChevronRight className="h-3 w-3 text-muted-foreground" />
                  )}
                </span>
              );
            })}
          </div>
          <div className="border-t border-border/70 px-4 py-2.5 text-2xs text-muted-foreground">
            The longest dependent chain to sign-off. A slip on any critical phase
            slips the whole close.
          </div>
        </Card>

        <Card>
          <SectionTitle
            icon={<Zap className="h-4 w-4 text-warn" />}
            action={
              <span className="text-2xs text-muted-foreground">
                {CLOSE_STATS.blocked} blocked
              </span>
            }
          >
            Blockers
          </SectionTitle>
          <div className="max-h-72 overflow-y-auto scrollbar-thin">
            {BLOCKERS.map((t) => (
              <button
                key={t.id}
                onClick={() => navigate(`/cockpit/phase/${t.phase}`)}
                className="flex w-full items-center gap-2.5 border-b border-border/50 px-3 py-2 text-left transition-colors last:border-0 hover:bg-accent/40"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-secondary text-2xs font-bold">
                  {t.phase}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium">{t.process}</div>
                  <div className="truncate text-2xs text-muted-foreground">
                    {t.blockedReason} · {t.entityId}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {t.ownerType === "agent" ? (
                    <span className="inline-flex items-center gap-1 text-2xs text-muted-foreground">
                      <Bot className="h-3 w-3 text-info" />
                      {t.ownerId}
                    </span>
                  ) : (
                    <span className="text-2xs text-muted-foreground">
                      {personName(t.ownerId)}
                    </span>
                  )}
                  <SeverityBadge severity={t.severity} />
                </div>
              </button>
            ))}
            {!BLOCKERS.length && (
              <div className="p-4 text-sm text-ok-foreground">
                No blockers — the close is clear.
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
