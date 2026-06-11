import { useParams, useNavigate } from "react-router-dom";
import {
  StatusChip,
  ConfidenceChip,
  TraceToSource,
} from "@/components/vocab";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BreakReasonChip } from "@/components/ic/BreakReasonChip";
import { getIcDetail } from "@/data/icAnalysis";
import { agentName } from "@/data/agents";
import { personName } from "@/data/people";
import { fmtMoney, fmtPct } from "@/lib/format";
import { useCurrencyStore } from "@/lib/stores";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  ArrowLeftRight,
  ArrowLeft,
  ArrowRight,
  Bot,
  Sparkles,
  Check,
  X,
  Scissors,
  CircleAlert,
} from "lucide-react";
import type { ReactNode } from "react";
import type { CurrencyCode } from "@/types";

function SideCard({
  role,
  entityId,
  name,
  func,
  amountUSD,
  ccy,
}: {
  role: string;
  entityId: string;
  name: string;
  func: string;
  amountUSD: number;
  ccy: CurrencyCode;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
        {role}
      </div>
      <div className="mt-1 font-mono text-sm font-semibold">{entityId}</div>
      <div className="truncate text-2xs text-muted-foreground">{name}</div>
      <div className="mt-3 text-xl font-semibold tnum">
        {fmtMoney(amountUSD, ccy)}
      </div>
      <div className="text-2xs text-muted-foreground">
        booked · functional {func}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-2xs uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="mt-0.5">{children}</div>
    </div>
  );
}

export function IntercompanyDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { ccy } = useCurrencyStore();
  const detail = id ? getIcDetail(id) : undefined;

  if (!detail) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate("/intercompany")}>
          <ArrowLeft className="h-4 w-4" />
          Intercompany
        </Button>
        <Card className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <ArrowLeftRight className="h-8 w-8 text-muted-foreground" />
          <div className="text-sm font-medium">Pair not found</div>
        </Card>
      </div>
    );
  }

  const { pair, fromName, toName, fromFunc, toFunc, variancePct, resolution, elimination } =
    detail;

  const elimTone = {
    ok: "bg-ok-subtle text-ok-foreground",
    warn: "bg-warn-subtle text-warn-foreground",
    danger: "bg-danger-subtle text-danger-foreground",
  }[elimination.tone];

  return (
    <div className="space-y-5">
      <button
        onClick={() => navigate("/intercompany")}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Intercompany
      </button>

      {/* Header */}
      <Card className="p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-foreground">
              <ArrowLeftRight className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-mono text-base font-semibold tracking-tight">
                  {pair.id}
                </h1>
                <StatusChip status={pair.status} />
                {pair.breakReason && <BreakReasonChip reason={pair.breakReason} />}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                <span className="font-mono">{pair.fromEntityId}</span>
                <ArrowRight className="h-3.5 w-3.5" />
                <span className="font-mono">{pair.toEntityId}</span>
                <span>· {pair.category}</span>
              </div>
              <div className="mt-2 flex items-center gap-2 text-2xs text-muted-foreground">
                {pair.agentId ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded bg-info-subtle text-info-foreground">
                      <Bot className="h-3 w-3" />
                    </span>
                    {agentName(pair.agentId)}
                  </span>
                ) : (
                  <span>Owner {personName(pair.owner)}</span>
                )}
                · aged {pair.ageDays}d · {pair.updatedLabel}
                <TraceToSource sourceRef={pair.sourceRef} />
              </div>
            </div>
          </div>
          <div
            className={cn(
              "flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium",
              elimTone
            )}
          >
            <Scissors className="h-4 w-4" />
            {elimination.label}
          </div>
        </div>
      </Card>

      {/* Both sides + variance */}
      <Card>
        <CardHeader className="border-b border-border/70 py-2.5">
          <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Both Sides
          </CardTitle>
        </CardHeader>
        <div className="grid grid-cols-1 items-center gap-4 p-5 md:grid-cols-[1fr_auto_1fr]">
          <SideCard
            role="From (originator)"
            entityId={pair.fromEntityId}
            name={fromName}
            func={fromFunc}
            amountUSD={pair.amountFromUSD}
            ccy={ccy}
          />
          <div className="flex flex-col items-center gap-1">
            <div className="text-2xs uppercase tracking-wide text-muted-foreground">
              Variance
            </div>
            <div
              className={cn(
                "rounded-lg px-3 py-2 text-lg font-semibold tnum",
                Math.abs(pair.differenceUSD) < 1
                  ? "text-ok-foreground"
                  : "bg-danger-subtle text-danger-foreground"
              )}
            >
              {fmtMoney(pair.differenceUSD, ccy)}
            </div>
            <div className="text-2xs text-muted-foreground tnum">
              {fmtPct(Math.abs(variancePct) / 100)} of balance
            </div>
          </div>
          <SideCard
            role="To (counterparty)"
            entityId={pair.toEntityId}
            name={toName}
            func={toFunc}
            amountUSD={pair.amountToUSD}
            ccy={ccy}
          />
        </div>
      </Card>

      {/* IC-03 proposed resolution */}
      <Card className={cn(pair.status === "matched" ? "" : "border-info/30")}>
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
          <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <Sparkles className="h-4 w-4 text-info" />
            {agentName(pair.agentId)} — Proposed Resolution
          </CardTitle>
          {pair.confidence != null && <ConfidenceChip score={pair.confidence} />}
        </CardHeader>
        <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-info-subtle text-info-foreground">
              <CircleAlert className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-semibold">{resolution.title}</div>
              <p className="mt-0.5 max-w-2xl text-xs text-muted-foreground">
                {resolution.body}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              onClick={() =>
                toast("Escalated to counterparties", {
                  description: `${pair.id} routed to both entity owners for confirmation.`,
                  tone: "warn",
                })
              }
            >
              <X className="h-4 w-4" />
              Escalate
            </Button>
            <Button
              onClick={() =>
                toast("Resolution applied", {
                  description: `${resolution.action} — ${pair.id} aligned and cleared for elimination.`,
                  tone: "ok",
                })
              }
            >
              <Check className="h-4 w-4" />
              {resolution.action}
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 border-t border-border/70 p-4 sm:grid-cols-4">
          <Field label="Category">
            <span className="text-xs font-medium">{pair.category}</span>
          </Field>
          <Field label="Break cause">
            {pair.breakReason ? (
              <BreakReasonChip reason={pair.breakReason} />
            ) : (
              <span className="text-xs text-muted-foreground">None</span>
            )}
          </Field>
          <Field label="Elimination">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-2xs font-medium",
                elimTone
              )}
            >
              {elimination.label}
            </span>
          </Field>
          <Field label="Aged">
            <span className="text-xs font-medium tnum">{pair.ageDays} days</span>
          </Field>
        </div>
      </Card>
    </div>
  );
}
