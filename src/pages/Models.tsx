import { useNavigate } from "react-router-dom";
import { PageHeader, KpiTile, StatusChip } from "@/components/vocab";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  SLM_MODELS,
  FALLBACK_MODELS,
  ROUTING,
  AGENT_TIERS,
  MODEL_STATS,
  type DeploymentLocus,
} from "@/data/models";
import { fmtInt, fmtPct } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  Boxes,
  Cpu,
  Sparkles,
  Server,
  Cloud,
  GitFork,
  BookMarked,
  ArrowRight,
} from "lucide-react";
import type { ReactNode } from "react";

function LocusChip({ locus }: { locus: DeploymentLocus }) {
  const vpc = locus === "VPC";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-2xs font-medium",
        vpc
          ? "border-ok/30 bg-ok-subtle text-ok-foreground"
          : "border-info/30 bg-info-subtle text-info-foreground"
      )}
    >
      {vpc ? <Server className="h-3 w-3" /> : <Cloud className="h-3 w-3" />}
      {locus}
    </span>
  );
}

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

export function Models() {
  const navigate = useNavigate();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Model Hub"
        description="A two-tier strategy: fast per-segment SLM fine-tunes self-hosted in the VPC, with a frontier Claude fallback on Amazon Bedrock for the hard cases."
        icon={<Boxes className="h-5 w-5" />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="SLM Fine-tunes"
          value={`${MODEL_STATS.slmCount}`}
          sublabel="per-segment · VPC"
          accent="ok"
          icon={<Cpu className="h-4 w-4" />}
        />
        <KpiTile
          label="Avg Eval Accuracy"
          value={fmtPct(MODEL_STATS.avgEval)}
          accent="ok"
        />
        <KpiTile
          label="Handled by SLM"
          value={fmtPct(ROUTING.slmShare)}
          sublabel={`${fmtInt(ROUTING.slmRequestsToday)} req today`}
          accent="info"
        />
        <KpiTile
          label="Escalated to Claude"
          value={fmtPct(ROUTING.escalatedShare)}
          sublabel={`${fmtInt(ROUTING.fallbackRequestsToday)} req today`}
          accent="info"
          icon={<Sparkles className="h-4 w-4" />}
        />
      </div>

      {/* Routing logic */}
      <Card>
        <SectionTitle icon={<GitFork className="h-4 w-4" />}>
          Routing Logic
        </SectionTitle>
        <div className="p-4">
          <p className="text-sm font-medium">{ROUTING.rule}</p>
          <div className="mt-3 flex items-center gap-3">
            <div className="flex-1">
              <div className="flex h-7 overflow-hidden rounded-md">
                <div
                  className="flex items-center justify-center bg-ok/80 text-2xs font-semibold text-white"
                  style={{ width: `${ROUTING.slmShare * 100}%` }}
                >
                  SLM {fmtPct(ROUTING.slmShare)}
                </div>
                <div
                  className="flex items-center justify-center bg-info/80 text-2xs font-semibold text-white"
                  style={{ width: `${ROUTING.escalatedShare * 100}%` }}
                >
                  Claude {fmtPct(ROUTING.escalatedShare)}
                </div>
              </div>
              <div className="mt-1 flex items-center justify-between text-2xs text-muted-foreground">
                <span>≥ {ROUTING.threshold} confidence → segment SLM (VPC)</span>
                <span>&lt; {ROUTING.threshold} → Claude on Bedrock</span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* SLM family */}
      <Card>
        <SectionTitle
          icon={<Cpu className="h-4 w-4" />}
          action={<LocusChip locus="VPC" />}
        >
          SLM Family — per-segment fine-tunes
        </SectionTitle>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Model</TableHead>
              <TableHead>Segment</TableHead>
              <TableHead>Base</TableHead>
              <TableHead>Version</TableHead>
              <TableHead className="text-right">Eval</TableHead>
              <TableHead className="text-right">Req today</TableHead>
              <TableHead className="text-right">p50</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {SLM_MODELS.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="font-mono text-2xs font-medium">
                  {m.name}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {m.segmentName}
                </TableCell>
                <TableCell className="font-mono text-2xs text-muted-foreground">
                  {m.base} · {m.params}
                </TableCell>
                <TableCell className="text-xs">{m.version}</TableCell>
                <TableCell className="text-right tnum text-xs text-ok-foreground">
                  {fmtPct(m.evalAccuracy)}
                </TableCell>
                <TableCell className="text-right tnum text-xs">
                  {fmtInt(m.requestsToday)}
                </TableCell>
                <TableCell className="text-right tnum text-2xs text-muted-foreground">
                  {m.p50LatencyMs}ms
                </TableCell>
                <TableCell>
                  <StatusChip status={m.status === "canary" ? "in-review" : "active"} label={m.status === "canary" ? "Canary" : "Active"} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Frontier fallback */}
      <Card>
        <SectionTitle
          icon={<Sparkles className="h-4 w-4 text-info" />}
          action={<LocusChip locus="Bedrock private" />}
        >
          Frontier Fallback — Claude on Amazon Bedrock
        </SectionTitle>
        <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2">
          {FALLBACK_MODELS.map((m) => (
            <div key={m.id} className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-info-subtle text-info-foreground">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{m.name}</div>
                    <div className="font-mono text-2xs text-muted-foreground">
                      {m.modelId}
                    </div>
                  </div>
                </div>
                <Badge variant="outline">{m.contextK}K ctx</Badge>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{m.role}</p>
              <div className="mt-2 flex items-center justify-between text-2xs text-muted-foreground">
                <LocusChip locus={m.deployment} />
                <span className="tnum">{fmtInt(m.requestsToday)} req today</span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Agent tiers + grounding backlink */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <SectionTitle icon={<Boxes className="h-4 w-4" />}>
            Fleet Routing — {MODEL_STATS.onSlm} on SLM · {MODEL_STATS.onClaude} on
            Claude
          </SectionTitle>
          <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3">
            {AGENT_TIERS.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-md border border-border/70 px-2.5 py-1.5"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium">{a.name}</div>
                  <div className="text-2xs text-muted-foreground">
                    {a.maturity}
                  </div>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-2xs font-medium",
                    a.tier === "SLM"
                      ? "bg-ok-subtle text-ok-foreground"
                      : "bg-info-subtle text-info-foreground"
                  )}
                >
                  {a.tier === "SLM" ? (
                    <Cpu className="h-3 w-3" />
                  ) : (
                    <Sparkles className="h-3 w-3" />
                  )}
                  {a.tier}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <SectionTitle icon={<BookMarked className="h-4 w-4" />}>
            What Grounds These Models
          </SectionTitle>
          <div className="p-4">
            <p className="text-xs text-muted-foreground">
              Both tiers are grounded in the governed Knowledge Layer — the
              accounting manual, prior filings, materiality matrices and authority
              schedules — so outputs are policy-anchored, not free-floating.
            </p>
            <button
              onClick={() => navigate("/knowledge")}
              className="group mt-3 flex w-full items-center gap-3 rounded-lg border border-border bg-card p-3 text-left transition-colors hover:border-primary/40 hover:bg-accent/40"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-secondary text-foreground">
                <BookMarked className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">Knowledge Layer</div>
                <div className="text-2xs text-muted-foreground">
                  See what grounds each agent
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
