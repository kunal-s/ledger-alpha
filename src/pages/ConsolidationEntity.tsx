import { useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { StatusChip, ConfidenceChip, TraceToSource } from "@/components/vocab";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useCurrencyStore } from "@/lib/stores";
import { fmtMoney, fmtFunctional } from "@/lib/format";
import { entitiesById } from "@/data/entities";
import {
  translateEntity,
  translationStatus,
  KEYSTONE_PREP,
} from "@/data/consolidation";
import { agentName } from "@/data/agents";
import { cn } from "@/lib/utils";
import {
  Layers,
  ArrowLeft,
  Lock,
  RefreshCw,
  Coins,
  ArrowRight,
  Bot,
} from "lucide-react";
import type { ReactNode } from "react";

function RateCard({
  label,
  func,
  ccy,
  rate,
  hint,
  highlight,
}: {
  label: string;
  func: string;
  ccy: string;
  rate: number;
  hint: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border p-3",
        highlight ? "border-primary/40 bg-primary/5" : "border-border bg-card"
      )}
    >
      <div className="text-2xs uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 text-lg font-semibold tnum">{rate.toFixed(4)}</div>
      <div className="text-2xs text-muted-foreground">
        1 {func} = {rate.toFixed(4)} {ccy}
      </div>
      <div className="mt-0.5 text-2xs text-muted-foreground">{hint}</div>
    </div>
  );
}

export function ConsolidationEntity() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { ccy } = useCurrencyStore();
  const entity = id ? entitiesById[id] : undefined;
  const t = useMemo(
    () => (id && entity ? translateEntity(id, ccy) : undefined),
    [id, entity, ccy]
  );

  if (!entity || !t) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate("/consolidation")}>
          <ArrowLeft className="h-4 w-4" />
          Consolidation
        </Button>
        <Card className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <Layers className="h-8 w-8 text-muted-foreground" />
          <div className="text-sm font-medium">Entity not found</div>
        </Card>
      </div>
    );
  }

  const func = entity.functionalCcy;

  // Translation rows: [label, functional value, rate applied, group value]
  type Row = {
    label: string;
    sub?: string;
    func?: number;
    rate?: number;
    rateLabel: string;
    group: number;
    emphasis?: boolean;
    section?: boolean;
  };

  const rows: Row[] = [
    { label: "Balance Sheet", rateLabel: "closing rate", group: NaN, section: true },
    {
      label: "Total assets",
      func: t.tb.assetsFunc,
      rate: t.rates.closing,
      rateLabel: "closing",
      group: t.assets,
    },
    {
      label: "Total liabilities",
      func: t.tb.liabilitiesFunc,
      rate: t.rates.closing,
      rateLabel: "closing",
      group: t.liabilities,
    },
    {
      label: "Net assets",
      sub: "= equity at closing rate",
      func: t.tb.equityFunc,
      rate: t.rates.closing,
      rateLabel: "closing",
      group: t.netAssets,
      emphasis: true,
    },
    { label: "Profit & Loss", rateLabel: "average rate", group: NaN, section: true },
    {
      label: "Revenue",
      func: t.tb.revenueFunc,
      rate: t.rates.average,
      rateLabel: "average",
      group: t.revenue,
    },
    {
      label: "Expenses",
      func: t.tb.expensesFunc,
      rate: t.rates.average,
      rateLabel: "average",
      group: t.expenses,
    },
    {
      label: "Net income",
      func: t.tb.netIncomeFunc,
      rate: t.rates.average,
      rateLabel: "average",
      group: t.netIncome,
      emphasis: true,
    },
    {
      label: "Equity Reconciliation",
      rateLabel: "",
      group: NaN,
      section: true,
    },
    {
      label: "Opening equity",
      func: t.tb.openingEquityFunc,
      rate: t.rates.opening,
      rateLabel: "opening",
      group: t.openingEquityTranslated,
    },
    {
      label: "Net income for period",
      func: t.tb.netIncomeFunc,
      rate: t.rates.average,
      rateLabel: "average",
      group: t.netIncomeTranslated,
    },
    {
      label: "Cumulative translation adjustment",
      sub: "balancing exchange difference → OCI",
      rateLabel: "balancing",
      group: t.cta,
      emphasis: true,
    },
    {
      label: "Closing equity",
      func: t.tb.equityFunc,
      rateLabel: "= net assets",
      group: t.closingEquity,
    },
  ];

  return (
    <div className="space-y-5">
      <button
        onClick={() => navigate("/consolidation")}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Consolidation
      </button>

      {/* Header */}
      <Card className="p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-foreground">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-mono text-base font-semibold tracking-tight">
                  {entity.id}
                </h1>
                <StatusChip status={entity.closeStatus} />
                <StatusChip status={translationStatus(entity.closeStatus)} />
              </div>
              <div className="mt-1 text-sm text-muted-foreground">
                {entity.name} · {entity.segment} · {entity.country}
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 font-medium">
                  <Lock className="h-3 w-3 text-muted-foreground" />
                  Functional {func}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 font-medium text-primary">
                  <Coins className="h-3 w-3" />
                  Group {ccy}
                </span>
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-border bg-muted/30 p-3 text-2xs text-muted-foreground lg:max-w-xs">
            <div className="flex items-center gap-1.5 font-medium text-foreground">
              <Bot className="h-3.5 w-3.5 text-info" />
              {agentName(KEYSTONE_PREP.agentId)} translated this entity
              <ConfidenceChip score={KEYSTONE_PREP.confidence} showIcon={false} />
            </div>
            <p className="mt-1">
              IAS 21 current-rate method. Functional figures are fixed; the group
              column re-presents when you switch USD / EUR / GBP.
            </p>
          </div>
        </div>
      </Card>

      {/* Rates */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <RateCard
          label="Closing rate"
          func={func}
          ccy={ccy}
          rate={t.rates.closing}
          hint="Balance-sheet items"
          highlight
        />
        <RateCard
          label="Average rate"
          func={func}
          ccy={ccy}
          rate={t.rates.average}
          hint="P&L items"
        />
        <RateCard
          label="Opening rate"
          func={func}
          ccy={ccy}
          rate={t.rates.opening}
          hint="Opening equity"
        />
      </div>

      {/* Translation math */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
          <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <RefreshCw className="h-4 w-4 text-foreground" />
            IAS 21 Translation — {func} functional → {ccy} group
          </CardTitle>
          <TraceToSource sourceRef={`CN-01·XLT·${entity.id}`} label="Evidence" />
        </CardHeader>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/70 text-2xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-2 text-left font-semibold">Line item</th>
                <th className="px-4 py-2 text-right font-semibold">
                  Functional ({func})
                  <Lock className="ml-1 inline h-2.5 w-2.5" />
                </th>
                <th className="px-4 py-2 text-right font-semibold">Rate</th>
                <th className="px-4 py-2 text-right font-semibold">
                  Group ({ccy})
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) =>
                r.section ? (
                  <tr key={`s-${i}`} className="bg-muted/40">
                    <td
                      colSpan={4}
                      className="px-4 py-1.5 text-2xs font-semibold uppercase tracking-wide text-muted-foreground"
                    >
                      {r.label}
                      {r.rateLabel && (
                        <span className="ml-2 font-normal normal-case text-muted-foreground">
                          · {r.rateLabel}
                        </span>
                      )}
                    </td>
                  </tr>
                ) : (
                  <tr
                    key={r.label}
                    className={cn(
                      "border-b border-border/50",
                      r.emphasis && "bg-primary/[0.03]",
                      r.label.includes("translation adjustment") &&
                        "bg-warn-subtle/40"
                    )}
                  >
                    <td className="px-4 py-2">
                      <div
                        className={cn(
                          "font-medium",
                          r.label.includes("translation adjustment") &&
                            "text-warn-foreground"
                        )}
                      >
                        {r.label}
                      </div>
                      {r.sub && (
                        <div className="text-2xs text-muted-foreground">
                          {r.sub}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">
                      {r.func != null ? fmtFunctional(r.func, func) : "—"}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums text-2xs text-muted-foreground">
                      {r.rate != null ? `× ${r.rate.toFixed(4)}` : r.rateLabel}
                    </td>
                    <td
                      className={cn(
                        "px-4 py-2 text-right font-semibold tabular-nums",
                        r.label.includes("translation adjustment")
                          ? "text-warn-foreground"
                          : "text-foreground"
                      )}
                    >
                      {fmtMoney(r.group, ccy)}
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>

        {/* Explicit CTA line */}
        <div className="border-t border-border/70 bg-warn-subtle/30 px-4 py-3">
          <div className="text-2xs font-semibold uppercase tracking-wide text-warn-foreground">
            Cumulative translation adjustment (CTA → OCI)
          </div>
          <p className="mt-1 font-mono text-xs text-foreground">
            CTA = net assets @ closing − (opening equity @ opening + net income @
            average)
          </p>
          <p className="mt-1 font-mono text-xs text-muted-foreground">
            = {fmtMoney(t.netAssets, ccy)} − ({fmtMoney(t.openingEquityTranslated, ccy)} +{" "}
            {fmtMoney(t.netIncomeTranslated, ccy)}) ={" "}
            <span className="font-semibold text-warn-foreground">
              {fmtMoney(t.cta, ccy)}
            </span>
          </p>
        </div>
      </Card>
    </div>
  );
}
