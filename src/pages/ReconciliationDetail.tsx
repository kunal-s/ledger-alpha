import { useParams, useNavigate } from "react-router-dom";
import {
  StatusChip,
  ConfidenceChip,
  TraceToSource,
} from "@/components/vocab";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RiskTierBadge } from "@/components/recon/RiskTierBadge";
import { getReconDetail } from "@/data/reconDetail";
import { figureForAccount } from "@/data/lineage";
import { agentName } from "@/data/agents";
import { personName, peopleById } from "@/data/people";
import { fmtMoney, fmtFull, fmtPct } from "@/lib/format";
import { useCurrencyStore } from "@/lib/stores";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  Scale,
  ArrowLeft,
  Bot,
  ShieldAlert,
  Check,
  X,
  FileInput,
  GitMerge,
  AlertCircle,
  GitCommitHorizontal,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";

const KIND_LABEL: Record<string, { label: string; cls: string }> = {
  timing: { label: "Timing", cls: "text-info-foreground" },
  unexplained: { label: "Unexplained", cls: "text-danger-foreground" },
  error: { label: "Error", cls: "text-danger-foreground" },
  fx: { label: "FX", cls: "text-warn-foreground" },
};

const STEP_ICON: Record<string, typeof FileInput> = {
  ingest: FileInput,
  match: GitMerge,
  residual: AlertCircle,
  recommend: GitCommitHorizontal,
};

function Balance({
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

function SectionTitle({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
      <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {children}
      </CardTitle>
      {action}
    </CardHeader>
  );
}

export function ReconciliationDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { ccy } = useCurrencyStore();
  const detail = id ? getReconDetail(id) : undefined;

  if (!detail) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate("/reconciliations")}>
          <ArrowLeft className="h-4 w-4" />
          Reconciliations
        </Button>
        <Card className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <Scale className="h-8 w-8 text-muted-foreground" />
          <div className="text-sm font-medium">Reconciliation not found</div>
        </Card>
      </div>
    );
  }

  const { recon, escalation } = detail;
  const maxBucket = Math.max(1, ...detail.ageing.map((b) => b.amountUSD));

  return (
    <div className="space-y-5">
      <button
        onClick={() => navigate("/reconciliations")}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Reconciliations
      </button>

      {/* Header */}
      <Card className="p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-foreground">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-mono text-base font-semibold tracking-tight">
                  {recon.refId}
                </h1>
                <StatusChip status={recon.status} />
                <RiskTierBadge tier={recon.riskTier} />
              </div>
              <div className="mt-1 text-sm text-muted-foreground">
                {recon.account} · {recon.entityId} · {recon.accountType} account
              </div>
              <div className="mt-2 flex items-center gap-2 text-2xs text-muted-foreground">
                {recon.agentId ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded bg-info-subtle text-info-foreground">
                      <Bot className="h-3 w-3" />
                    </span>
                    Certified by {agentName(recon.agentId)}
                    {recon.confidence != null && (
                      <ConfidenceChip score={recon.confidence} showIcon={false} />
                    )}
                  </span>
                ) : (
                  <span>Prepared by {personName(recon.preparer)}</span>
                )}
                <TraceToSource
                  sourceRef={recon.sourceRef}
                  figureId={figureForAccount(recon.accountCode)}
                  label="Trace lineage"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6">
            <Balance label="GL balance" value={fmtMoney(recon.glBalanceUSD, ccy)} />
            <Balance
              label="Sub-ledger"
              value={fmtMoney(recon.subledgerBalanceUSD, ccy)}
            />
            <Balance
              label="Variance"
              value={fmtMoney(recon.varianceUSD, ccy)}
              tone={
                Math.abs(recon.varianceUSD) < 1
                  ? "text-ok-foreground"
                  : "text-danger-foreground"
              }
            />
          </div>
        </div>
      </Card>

      {/* Four-eyes escalation */}
      {escalation && (
        <Card className="border-danger/30 bg-danger-subtle/40">
          <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-danger/10 text-danger-foreground">
                <ShieldAlert className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  Escalated by RX-01 — four-eyes review required
                  <Badge variant="outline" className="gap-1">
                    <Users className="h-3 w-3" />
                    Four-eyes
                  </Badge>
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  Aged unexplained variance above tolerance. Assigned to{" "}
                  <span className="font-medium text-foreground">
                    {personName(escalation.toId)}
                  </span>{" "}
                  ({peopleById[escalation.toId]?.title ?? escalation.role}) ·{" "}
                  {escalation.sinceLabel}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="outline"
                onClick={() =>
                  toast("Reconciliation rejected", {
                    description: `Returned to RX-01 with a note. ${personName(escalation.toId)} requested rework.`,
                    tone: "danger",
                  })
                }
              >
                <X className="h-4 w-4" />
                Reject
              </Button>
              <Button
                onClick={() =>
                  toast("Reconciliation certified", {
                    description: `${recon.refId} approved under four-eyes control by ${personName(escalation.toId)}.`,
                    tone: "ok",
                  })
                }
              >
                <Check className="h-4 w-4" />
                Approve & certify
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Summary chips */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-3">
          <div className="text-2xs uppercase tracking-wide text-muted-foreground">
            Items
          </div>
          <div className="mt-0.5 text-lg font-semibold tnum">
            {fmtFull(detail.totalItems)}
          </div>
        </Card>
        <Card className="p-3">
          <div className="text-2xs uppercase tracking-wide text-muted-foreground">
            Auto-matched
          </div>
          <div className="mt-0.5 text-lg font-semibold tnum text-ok-foreground">
            {fmtPct(detail.matchRate)}
          </div>
        </Card>
        <Card className="p-3">
          <div className="text-2xs uppercase tracking-wide text-muted-foreground">
            Reconciling items
          </div>
          <div className="mt-0.5 text-lg font-semibold tnum text-warn-foreground">
            {detail.reconcilingItems.length}
          </div>
        </Card>
        <Card className="p-3">
          <div className="text-2xs uppercase tracking-wide text-muted-foreground">
            Oldest item
          </div>
          <div className="mt-0.5 text-lg font-semibold tnum">
            {recon.oldestItemDays > 0 ? `${recon.oldestItemDays}d` : "—"}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Left — items */}
        <div className="space-y-4 lg:col-span-2">
          {/* Reconciling items */}
          <Card>
            <SectionTitle>
              Reconciling Items
            </SectionTitle>
            {detail.reconcilingItems.length === 0 ? (
              <div className="flex items-center gap-2 p-4 text-sm text-ok-foreground">
                <Check className="h-4 w-4" />
                Fully tied out — no open reconciling items.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Age</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detail.reconcilingItems.map((it) => (
                    <TableRow key={it.ref}>
                      <TableCell className="font-mono text-2xs">{it.ref}</TableCell>
                      <TableCell className="text-xs">{it.description}</TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            "text-2xs font-medium",
                            KIND_LABEL[it.kind ?? "timing"].cls
                          )}
                        >
                          {KIND_LABEL[it.kind ?? "timing"].label}
                        </span>
                      </TableCell>
                      <TableCell className="text-right tnum text-xs">
                        {it.ageDays}d
                      </TableCell>
                      <TableCell className="text-right tnum text-xs font-medium">
                        {fmtMoney(it.amountUSD, ccy)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>

          {/* Matched items */}
          <Card>
            <SectionTitle
              action={
                <span className="text-2xs text-muted-foreground">
                  Showing {detail.matchedItems.length} of{" "}
                  {fmtFull(detail.matchedCount)} matched
                </span>
              }
            >
              Matched Items
            </SectionTitle>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {detail.matchedItems.map((it) => (
                  <TableRow key={it.ref}>
                    <TableCell className="font-mono text-2xs">{it.ref}</TableCell>
                    <TableCell className="text-xs">{it.description}</TableCell>
                    <TableCell className="text-2xs text-muted-foreground">
                      {it.dateLabel}
                    </TableCell>
                    <TableCell className="font-mono text-2xs text-muted-foreground">
                      {it.source}
                    </TableCell>
                    <TableCell className="text-right tnum text-xs">
                      {fmtMoney(it.amountUSD, ccy)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </div>

        {/* Right — ageing + rationale */}
        <div className="space-y-4">
          {/* Ageing breakdown */}
          <Card>
            <SectionTitle>Ageing Breakdown</SectionTitle>
            <div className="space-y-2.5 p-4">
              {detail.ageing.map((b) => (
                <div key={b.label}>
                  <div className="flex items-center justify-between text-2xs">
                    <span className="font-medium">{b.label}</span>
                    <span className="text-muted-foreground tnum">
                      {b.count} · {fmtMoney(b.amountUSD, ccy)}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        b.label === "90d+"
                          ? "bg-danger"
                          : b.label === "61–90d"
                          ? "bg-warn"
                          : "bg-info"
                      )}
                      style={{
                        width: `${Math.max(b.amountUSD > 0 ? 6 : 0, (b.amountUSD / maxBucket) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* RX-01 rationale */}
          <Card>
            <SectionTitle
              action={<TraceToSource sourceRef={recon.sourceRef} label="Evidence" />}
            >
              RX-01 Match Rationale
            </SectionTitle>
            <div className="p-4">
              <ol className="space-y-0">
                {detail.rationale.map((step, i) => {
                  const Icon = STEP_ICON[step.key] ?? FileInput;
                  const last = i === detail.rationale.length - 1;
                  return (
                    <li key={step.key} className="flex gap-3 pb-4 last:pb-0">
                      <div className="flex flex-col items-center">
                        <div
                          className={cn(
                            "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border",
                            step.key === "recommend"
                              ? "border-primary/40 bg-primary/10 text-primary"
                              : "border-border bg-secondary text-muted-foreground"
                          )}
                        >
                          <Icon className="h-3 w-3" />
                        </div>
                        {!last && <div className="mt-1 w-px flex-1 bg-border" />}
                      </div>
                      <div className="-mt-0.5 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                            {step.label}
                          </span>
                          {step.meta && (
                            <span className="text-2xs text-muted-foreground">
                              · {step.meta}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-xs font-medium text-foreground">
                          {step.title}
                        </div>
                        <p className="mt-0.5 text-2xs text-muted-foreground">
                          {step.body}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
              {recon.confidence != null && (
                <div className="mt-1 flex items-center gap-2 border-t border-border/70 pt-3">
                  <span className="text-2xs text-muted-foreground">
                    RX-01 confidence
                  </span>
                  <ConfidenceChip score={recon.confidence} />
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
