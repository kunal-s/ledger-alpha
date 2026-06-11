import { useParams, useNavigate, Link } from "react-router-dom";
import {
  StatusChip,
  ConfidenceChip,
  TraceToSource,
  Sparkline,
} from "@/components/vocab";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TrendChart } from "@/components/charts/TrendChart";
import { MaturityBadge, ModelChip } from "@/components/agents/AgentBits";
import { agentsById } from "@/data/agents";
import {
  AGENT_RUNS,
  OVERRIDE_TRENDS,
  getReasoningTrace,
  getAgentDetailStats,
  type MaterialityTier,
} from "@/data/agentRuns";
import { fmtInt, fmtPct, fmtMoney } from "@/lib/format";
import { useCurrencyStore } from "@/lib/stores";
import { cn } from "@/lib/utils";
import {
  Bot,
  ArrowLeft,
  ShieldAlert,
  ArrowRight,
  Check,
  X,
  CircleDot,
  FileInput,
  BookMarked,
  Lightbulb,
  GitCommitHorizontal,
  Gauge,
} from "lucide-react";
import type { ReactNode } from "react";

const TIER_VARIANT: Record<
  MaterialityTier,
  "danger" | "warn" | "info" | "default"
> = {
  Material: "danger",
  High: "warn",
  Medium: "info",
  Low: "default",
};

const STEP_ICON = {
  input: FileInput,
  policy: BookMarked,
  candidate: Lightbulb,
  decision: GitCommitHorizontal,
  confidence: Gauge,
} as const;

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: ReactNode;
  tone?: string;
}) {
  return (
    <div>
      <div className="text-2xs uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className={cn("mt-0.5 text-lg font-semibold tnum", tone)}>{value}</div>
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <CardHeader className="border-b border-border/70 py-2.5">
      <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {children}
      </CardTitle>
    </CardHeader>
  );
}

export function AgentDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { ccy } = useCurrencyStore();
  const agent = id ? agentsById[id] : undefined;

  if (!agent) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate("/agents")}>
          <ArrowLeft className="h-4 w-4" />
          Agent Fleet
        </Button>
        <Card className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <Bot className="h-8 w-8 text-muted-foreground" />
          <div className="text-sm font-medium">Agent not found</div>
          <div className="text-xs text-muted-foreground">
            No agent matches "{id}".
          </div>
        </Card>
      </div>
    );
  }

  const runs = AGENT_RUNS[agent.id];
  const stats = getAgentDetailStats(agent.id);
  const trace = getReasoningTrace(agent.id);
  const override = OVERRIDE_TRENDS[agent.id];

  return (
    <div className="space-y-5">
      {/* Back + header */}
      <div>
        <button
          onClick={() => navigate("/agents")}
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Agent Fleet
        </button>

        <Card className="p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-info-subtle text-info-foreground">
                <Bot className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-semibold tracking-tight">
                    {agent.name}
                  </h1>
                  <span className="font-mono text-sm text-muted-foreground">
                    {agent.id}
                  </span>
                  <StatusChip status={agent.status} />
                </div>
                <div className="mt-1 text-sm text-muted-foreground">
                  {agent.domain} agent · {agent.scope}
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <MaturityBadge maturity={agent.maturity} />
                  <ModelChip model={agent.model} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-5 lg:gap-7">
              <Stat label="Actions today" value={fmtInt(agent.actionsToday)} />
              <Stat
                label="Confidence"
                value={fmtPct(agent.confidenceAvg)}
                tone="text-ok-foreground"
              />
              <Stat
                label="Override"
                value={fmtPct(agent.humanOverrideRate)}
                tone="text-warn-foreground"
              />
              <Stat label="Runs logged" value={fmtInt(stats.runs)} />
            </div>
          </div>
        </Card>
      </div>

      {/* Governance note */}
      <Link
        to="/sod"
        className="group flex items-center gap-3 rounded-lg border border-info/30 bg-info-subtle/60 px-4 py-3 transition-colors hover:bg-info-subtle"
      >
        <ShieldAlert className="h-4 w-4 shrink-0 text-info-foreground" />
        <div className="flex-1 text-xs">
          <span className="font-semibold text-info-foreground">
            This agent is a user in the Segregation of Duties matrix.
          </span>{" "}
          <span className="text-muted-foreground">
            {agent.name} holds scoped permissions and is monitored for SoD
            conflicts like any human actor.
          </span>
        </div>
        <span className="flex items-center gap-1 text-2xs font-medium text-info-foreground">
          View in SoD
          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </span>
      </Link>

      {/* Tabs */}
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="runs">Run history</TabsTrigger>
          <TabsTrigger value="trace">Reasoning trace</TabsTrigger>
          <TabsTrigger value="override">Override trend</TabsTrigger>
        </TabsList>

        {/* Overview */}
        <TabsContent value="overview">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <SectionTitle>Scope & Autonomy</SectionTitle>
              <div className="space-y-4 p-4">
                <p className="text-sm text-foreground">{agent.scope}</p>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <Stat
                    label="Auto-applied"
                    value={fmtInt(stats.autoApplied)}
                    tone="text-ok-foreground"
                  />
                  <Stat label="Proposed" value={fmtInt(stats.runs - stats.autoApplied - stats.escalated - stats.overridden)} />
                  <Stat
                    label="Escalated"
                    value={fmtInt(stats.escalated)}
                    tone="text-warn-foreground"
                  />
                  <Stat
                    label="Overridden"
                    value={fmtInt(stats.overridden)}
                    tone="text-danger-foreground"
                  />
                </div>
                <div className="rounded-lg border border-border bg-muted/40 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-2xs uppercase tracking-wide text-muted-foreground">
                      30-day override trend
                    </span>
                    <span className="text-xs font-semibold tnum text-warn-foreground">
                      {fmtPct(agent.humanOverrideRate)}
                    </span>
                  </div>
                  <div className="mt-2">
                    <Sparkline
                      data={override.map((o) => o.value)}
                      tone="warn"
                      width={520}
                      height={36}
                      className="w-full"
                    />
                  </div>
                </div>
              </div>
            </Card>

            <Card>
              <SectionTitle>Model & Governance</SectionTitle>
              <div className="space-y-3 p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Model</span>
                  <ModelChip model={agent.model} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Maturity</span>
                  <MaturityBadge maturity={agent.maturity} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Material/high runs</span>
                  <span className="font-medium tnum">{fmtInt(stats.material)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Reads from</span>
                  <Link to="/data" className="font-medium text-primary hover:underline">
                    Golden source
                  </Link>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Governed in</span>
                  <Link to="/sod" className="font-medium text-primary hover:underline">
                    SoD matrix
                  </Link>
                </div>
              </div>
            </Card>
          </div>
        </TabsContent>

        {/* Run history */}
        <TabsContent value="runs">
          <Card>
            <SectionTitle>Run History · {fmtInt(runs.length)} runs</SectionTitle>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Run ID</TableHead>
                  <TableHead>Target system</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead className="text-right">Materiality</TableHead>
                  <TableHead>Reversible</TableHead>
                  <TableHead>Outcome</TableHead>
                  <TableHead className="text-right">Conf.</TableHead>
                  <TableHead className="text-right">Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {runs.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-2xs">{r.id}</TableCell>
                    <TableCell className="font-mono text-2xs text-muted-foreground">
                      {r.targetSystem}
                    </TableCell>
                    <TableCell className="text-xs">{r.entityId}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <span className="tnum text-xs">
                          {fmtMoney(r.materialityUSD, ccy)}
                        </span>
                        <Badge variant={TIER_VARIANT[r.materialityTier]}>
                          {r.materialityTier}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      {r.reversible ? (
                        <span className="inline-flex items-center gap-1 text-2xs text-ok-foreground">
                          <Check className="h-3 w-3" /> Yes
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-2xs text-muted-foreground">
                          <X className="h-3 w-3" /> No
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusChip status={r.outcome} />
                    </TableCell>
                    <TableCell className="text-right">
                      <ConfidenceChip score={r.confidence} showIcon={false} />
                    </TableCell>
                    <TableCell className="text-right text-2xs tabular-nums text-muted-foreground">
                      {r.dateLabel} · {r.timeLabel}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* Reasoning trace */}
        <TabsContent value="trace">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
              <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Reasoning Trace
              </CardTitle>
              <div className="flex items-center gap-2 text-2xs text-muted-foreground">
                <span className="font-mono">{trace.run.id}</span>
                <TraceToSource sourceRef={trace.run.id} label="Evidence" />
              </div>
            </CardHeader>

            {/* Run being traced */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border/70 bg-muted/30 px-4 py-3 text-xs">
              <div>
                <span className="text-muted-foreground">Entity </span>
                <span className="font-medium">{trace.run.entityId}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Target </span>
                <span className="font-mono">{trace.run.targetSystem}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Materiality </span>
                <span className="font-medium tnum">
                  {fmtMoney(trace.run.materialityUSD, ccy)}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">Outcome</span>
                <StatusChip status={trace.run.outcome} />
              </div>
              <div className="text-muted-foreground">
                Policy: <span className="text-foreground">{trace.policyRef}</span>
              </div>
            </div>

            {/* Steps */}
            <div className="p-4">
              <ol className="relative space-y-0">
                {trace.steps.map((step, i) => {
                  const Icon = STEP_ICON[step.key];
                  const last = i === trace.steps.length - 1;
                  return (
                    <li key={step.key} className="flex gap-3.5 pb-5 last:pb-0">
                      {/* rail */}
                      <div className="relative flex flex-col items-center">
                        <div
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border",
                            step.key === "confidence"
                              ? "border-ok/40 bg-ok-subtle text-ok-foreground"
                              : step.key === "decision"
                              ? "border-primary/40 bg-primary/10 text-primary"
                              : "border-border bg-secondary text-muted-foreground"
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                        {!last && (
                          <div className="mt-1 w-px flex-1 bg-border" />
                        )}
                      </div>
                      {/* body */}
                      <div className="-mt-0.5 flex-1 pb-1">
                        <div className="flex items-center gap-2">
                          <span className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                            {step.label}
                          </span>
                          {step.meta && (
                            <span className="text-2xs text-muted-foreground">
                              · {step.meta}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-sm font-medium text-foreground">
                          {step.title}
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {step.body}
                        </p>
                        {step.key === "confidence" && (
                          <div className="mt-1.5">
                            <ConfidenceChip score={trace.run.confidence} />
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </Card>
        </TabsContent>

        {/* Override trend */}
        <TabsContent value="override">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
              <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Human-Override Rate · 30 days
              </CardTitle>
              <div className="flex items-center gap-2 text-2xs">
                <CircleDot className="h-3 w-3 text-warn" />
                <span className="text-muted-foreground">
                  Current{" "}
                  <span className="font-semibold tnum text-warn-foreground">
                    {fmtPct(agent.humanOverrideRate)}
                  </span>
                </span>
              </div>
            </CardHeader>
            <div className="p-4">
              <TrendChart
                data={override}
                tone="warn"
                type="area"
                height={240}
                valueFormatter={(v) => `${v.toFixed(1)}%`}
                domain={[0, "auto"]}
              />
              <p className="mt-2 text-2xs text-muted-foreground">
                Override rate is the share of this agent's actions a human
                corrected. A declining trend reflects rising trust as the agent
                matures from {agent.maturity.toLowerCase()} toward full autonomy.
              </p>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
