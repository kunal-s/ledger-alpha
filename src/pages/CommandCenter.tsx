import { useNavigate } from "react-router-dom";
import {
  KpiTile,
  SeverityBadge,
  StatusChip,
  ActivityRow,
  ConfidenceChip,
  TraceToSource,
  Sparkline,
} from "@/components/vocab";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TrendChart } from "@/components/charts/TrendChart";
import { useCurrencyStore } from "@/lib/stores";
import { fmtMoney, fmtInt } from "@/lib/format";
import { VITAL_SIGNS } from "@/data";
import { TRENDS, HERO_TRENDS } from "@/data/trends";
import {
  TOP_EXCEPTIONS,
  CERTIFICATIONS,
  ACTIVITY_FEED,
} from "@/data/commandCenter";
import { toast } from "@/lib/toast";
import { pickFigureId } from "@/data/lineage";
import { PRIMARY_PERSON, personName } from "@/data/people";
import { usePeriodStore } from "@/lib/stores";
import {
  Bot,
  User,
  ArrowRight,
  AlertTriangle,
  ShieldCheck,
  Activity as ActivityIcon,
  Clock,
  TimerReset,
  BadgeCheck,
  FileSpreadsheet,
  AlertOctagon,
  Zap,
  GitCompareArrows,
} from "lucide-react";
import type { ReactNode } from "react";

function SectionTitle({
  icon,
  children,
  action,
}: {
  icon: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
      <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <span className="text-foreground">{icon}</span>
        {children}
      </CardTitle>
      {action}
    </CardHeader>
  );
}

export function CommandCenter() {
  const navigate = useNavigate();
  const { ccy } = useCurrencyStore();
  const { period, wd } = usePeriodStore();
  const firstName = PRIMARY_PERSON.name.split(" ")[0];

  const kpis = [
    {
      label: "Days to Close",
      value: VITAL_SIGNS.daysToClose.toFixed(1),
      unit: "days",
      sublabel: `target ${VITAL_SIGNS.daysToCloseTarget.toFixed(1)}`,
      t: TRENDS.daysToClose,
      tone: "warn" as const,
      accent: "warn" as const,
      route: "/cockpit",
    },
    {
      label: "Auto-certified",
      value: `${VITAL_SIGNS.autoCertifiedPct.toFixed(1)}%`,
      t: TRENDS.autoCertified,
      tone: "ok" as const,
      accent: "ok" as const,
      route: "/reconciliations",
    },
    {
      label: "JEs Automated",
      value: `${VITAL_SIGNS.jesAutomatedPct.toFixed(1)}%`,
      t: TRENDS.jesAutomated,
      tone: "ok" as const,
      accent: "ok" as const,
      route: "/journals",
    },
    {
      label: "Open Exceptions",
      value: fmtInt(VITAL_SIGNS.openExceptions),
      t: TRENDS.openExceptions,
      tone: "danger" as const,
      accent: "danger" as const,
      route: "/reconciliations",
    },
    {
      label: "Agent Actions Today",
      value: fmtInt(VITAL_SIGNS.agentActionsToday),
      t: TRENDS.agentActions,
      tone: "info" as const,
      accent: "info" as const,
      route: "/agents",
    },
    {
      label: "IC Mismatches",
      value: `${VITAL_SIGNS.icMismatchPct.toFixed(1)}%`,
      t: TRENDS.icMismatch,
      tone: "warn" as const,
      accent: "warn" as const,
      route: "/intercompany",
    },
  ];

  return (
    <div className="space-y-5">
      {/* 1 · Welcome strip */}
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Good morning, {firstName}
          </h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            {period} · WD+{wd} — group close across 214 entities and 6 segments
            is on track.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() =>
              toast("Close Cockpit", {
                description: "Opening the orchestration view.",
                tone: "info",
              })
            }
          >
            <TimerReset className="h-4 w-4" />
            Close Cockpit
          </Button>
          <Button onClick={() => navigate("/queue")}>
            Review my queue
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* 2 · Six KPI tiles with sparkline + delta */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => (
          <KpiTile
            key={k.label}
            label={k.label}
            value={k.value}
            unit={k.unit}
            sublabel={k.sublabel}
            delta={k.t.deltaLabel}
            trend={k.t.trend}
            goodWhen={k.t.goodWhen}
            accent={k.accent}
            onClick={() => navigate(k.route)}
            chart={
              <Sparkline
                data={k.t.points.map((p) => p.value)}
                tone={k.tone}
                width={72}
                height={30}
              />
            }
          />
        ))}
      </div>

      {/* 3 · What needs attention (two columns) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left — top exceptions */}
        <Card>
          <SectionTitle
            icon={<AlertTriangle className="h-4 w-4 text-danger" />}
            action={
              <button
                onClick={() => navigate("/reconciliations")}
                className="flex items-center gap-1 text-2xs font-medium text-primary hover:underline"
              >
                All {VITAL_SIGNS.openExceptions} exceptions
                <ArrowRight className="h-3 w-3" />
              </button>
            }
          >
            Top Exceptions
          </SectionTitle>
          <div className="px-1.5 py-1">
            {TOP_EXCEPTIONS.map((ex) => (
              <ActivityRow
                key={ex.id}
                onClick={() => navigate(ex.route)}
                icon={
                  ex.kind === "ic" ? (
                    <GitCompareArrows className="h-3.5 w-3.5" />
                  ) : (
                    <AlertOctagon className="h-3.5 w-3.5" />
                  )
                }
                title={<span className="font-medium">{ex.title}</span>}
                meta={
                  <span className="flex items-center gap-2">
                    <span className="truncate">{ex.detail}</span>
                    {ex.confidence != null && (
                      <ConfidenceChip score={ex.confidence} showIcon={false} />
                    )}
                    <TraceToSource sourceRef={ex.sourceRef} />
                  </span>
                }
                right={
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-sm font-semibold tnum text-foreground">
                      {fmtMoney(ex.amountUSD, ccy)}
                    </span>
                    <SeverityBadge severity={ex.severity} />
                  </div>
                }
              />
            ))}
          </div>
        </Card>

        {/* Right — certifications awaiting Helena */}
        <Card>
          <SectionTitle
            icon={<ShieldCheck className="h-4 w-4 text-ok" />}
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  toast("Bulk review started", {
                    description: `${CERTIFICATIONS.length} entity close packages queued for ${PRIMARY_PERSON.name.split(" ")[0]}'s sign-off.`,
                    tone: "ok",
                  })
                }
              >
                <BadgeCheck className="h-3.5 w-3.5" />
                Review all
              </Button>
            }
          >
            Certifications awaiting you
          </SectionTitle>
          <div className="px-1.5 py-1">
            {CERTIFICATIONS.map((c) => (
              <ActivityRow
                key={c.entityId}
                onClick={() => navigate("/cockpit")}
                icon={<FileSpreadsheet className="h-3.5 w-3.5" />}
                title={
                  <span className="font-medium">
                    {c.entityId}
                    <span className="ml-2 font-normal text-muted-foreground">
                      {c.segment}
                    </span>
                  </span>
                }
                meta={
                  <span className="flex items-center gap-2">
                    Prepared by {personName(c.controller)}
                    <ConfidenceChip score={c.confidence} />
                  </span>
                }
                right={<StatusChip status="review" label={c.status} />}
              />
            ))}
          </div>
        </Card>
      </div>

      {/* 4 · Activity stream */}
      <Card>
        <SectionTitle
          icon={<ActivityIcon className="h-4 w-4 text-info" />}
          action={
            <span className="flex items-center gap-1.5 text-2xs text-muted-foreground">
              <span className="flex h-1.5 w-1.5 animate-pulse-soft rounded-full bg-ok" />
              Live · {fmtInt(VITAL_SIGNS.agentActionsToday)} agent actions today
            </span>
          }
        >
          Activity Stream
        </SectionTitle>
        <div className="px-1.5 py-1">
          {ACTIVITY_FEED.map((a) => (
            <ActivityRow
              key={a.id}
              icon={
                a.actorType === "agent" ? (
                  <Bot className="h-3.5 w-3.5 text-info" />
                ) : (
                  <User className="h-3.5 w-3.5" />
                )
              }
              title={
                <span>
                  <span className="font-medium">{a.actor}</span>{" "}
                  <span className="text-muted-foreground">{a.summary}</span>
                </span>
              }
              right={
                a.actorType === "agent" && a.confidence != null ? (
                  <span className="flex items-center gap-2">
                    <ConfidenceChip score={a.confidence} />
                    {a.sourceRef && (
                      <TraceToSource
                        sourceRef={a.sourceRef}
                        figureId={pickFigureId(a.id)}
                      />
                    )}
                  </span>
                ) : (
                  <StatusChip status="posted" label="done" dot={false} />
                )
              }
              time={a.timeLabel}
            />
          ))}
        </div>
      </Card>

      {/* 5 · Three trend charts (30-day) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <SectionTitle icon={<TimerReset className="h-4 w-4" />}>
            Days to Close · 30d
          </SectionTitle>
          <div className="p-3">
            <TrendChart
              data={HERO_TRENDS.daysToClose.points}
              tone="warn"
              type="line"
              valueFormatter={(v) => v.toFixed(1)}
              domain={[4, 8]}
            />
          </div>
        </Card>

        <Card>
          <SectionTitle icon={<BadgeCheck className="h-4 w-4" />}>
            Auto-certification % · 30d
          </SectionTitle>
          <div className="p-3">
            <TrendChart
              data={HERO_TRENDS.autoCertified.points}
              tone="ok"
              type="area"
              valueFormatter={(v) => `${v.toFixed(0)}%`}
              domain={[60, 80]}
            />
          </div>
        </Card>

        <Card>
          <SectionTitle icon={<Zap className="h-4 w-4" />}>
            Exceptions Burn-down · 30d
          </SectionTitle>
          <div className="p-3">
            <TrendChart
              data={HERO_TRENDS.exceptionsBurndown.points}
              tone="danger"
              type="area"
              valueFormatter={(v) => `${v.toFixed(0)}`}
              domain={[40, 100]}
            />
          </div>
        </Card>
      </div>
    </div>
  );
}
