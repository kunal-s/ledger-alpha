import { useState } from "react";
import {
  PageHeader,
  KpiTile,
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
import {
  SEGMENT_PL,
  GROUP_PL_TOTAL,
  FLUX_LINES,
  FLUX_NARRATIVES,
  REPORTING_STATS,
} from "@/data/reporting";
import { fmtMoney } from "@/lib/format";
import { useCurrencyStore } from "@/lib/stores";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  Bot,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Check,
} from "lucide-react";
import type { ReactNode } from "react";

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

function Variance({ pct }: { pct: number }) {
  const good = pct >= 0;
  const Icon = good ? TrendingUp : TrendingDown;
  return (
    <span
      className={cn(
        "inline-flex items-center justify-end gap-0.5 tnum text-xs font-medium",
        good ? "text-ok-foreground" : "text-danger-foreground"
      )}
    >
      <Icon className="h-3 w-3" />
      {good ? "+" : ""}
      {pct.toFixed(1)}%
    </span>
  );
}

export function Reporting() {
  const { ccy } = useCurrencyStore();
  // Human-owned final narratives (editable; seeded from VR-02 drafts).
  const [narratives, setNarratives] = useState<Record<string, string>>(() =>
    Object.fromEntries(FLUX_NARRATIVES.map((n) => [n.key, n.draft]))
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Management Reporting"
        description="Segment P&L against budget and forecast. VR-02 Fluxion auto-drafts the flux narrative for each material variance — the human owns materiality, tone and the final word."
        icon={<BarChart3 className="h-5 w-5" />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="Group Revenue"
          value={fmtMoney(GROUP_PL_TOTAL.actual, ccy)}
          accent="info"
        />
        <KpiTile
          label="vs Budget"
          value={`${GROUP_PL_TOTAL.variancePct >= 0 ? "+" : ""}${GROUP_PL_TOTAL.variancePct.toFixed(1)}%`}
          trend={GROUP_PL_TOTAL.variancePct >= 0 ? "up" : "down"}
          goodWhen="up"
          accent={GROUP_PL_TOTAL.variancePct >= 0 ? "ok" : "warn"}
        />
        <KpiTile
          label="Material Variances"
          value={`${REPORTING_STATS.materialVariances}`}
          sublabel="≥ 5% vs budget"
          accent="warn"
        />
        <KpiTile
          label="Narratives Drafted"
          value={`${REPORTING_STATS.narrativesDrafted}`}
          sublabel="VR-02 Fluxion"
          accent="ok"
          icon={<Bot className="h-4 w-4" />}
        />
      </div>

      {/* Segment P&L */}
      <Card>
        <SectionTitle icon={<BarChart3 className="h-4 w-4" />}>
          Segment P&amp;L vs Budget &amp; Forecast
        </SectionTitle>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Segment</TableHead>
              <TableHead className="text-right">Actual</TableHead>
              <TableHead className="text-right">Budget</TableHead>
              <TableHead className="text-right">Forecast</TableHead>
              <TableHead className="text-right">Prior</TableHead>
              <TableHead className="text-right">Var vs Bud</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {SEGMENT_PL.map((s) => (
              <TableRow key={s.code}>
                <TableCell className="text-xs font-medium">{s.name}</TableCell>
                <TableCell className="text-right tnum text-xs font-medium">
                  {fmtMoney(s.actual, ccy)}
                </TableCell>
                <TableCell className="text-right tnum text-xs text-muted-foreground">
                  {fmtMoney(s.budget, ccy)}
                </TableCell>
                <TableCell className="text-right tnum text-xs text-muted-foreground">
                  {fmtMoney(s.forecast, ccy)}
                </TableCell>
                <TableCell className="text-right tnum text-xs text-muted-foreground">
                  {fmtMoney(s.prior, ccy)}
                </TableCell>
                <TableCell className="text-right">
                  <Variance pct={s.variancePct} />
                </TableCell>
              </TableRow>
            ))}
            <TableRow className="border-t-2 border-border font-semibold">
              <TableCell className="text-xs">Group total</TableCell>
              <TableCell className="text-right tnum text-xs">
                {fmtMoney(GROUP_PL_TOTAL.actual, ccy)}
              </TableCell>
              <TableCell className="text-right tnum text-xs">
                {fmtMoney(GROUP_PL_TOTAL.budget, ccy)}
              </TableCell>
              <TableCell className="text-right tnum text-xs">
                {fmtMoney(GROUP_PL_TOTAL.forecast, ccy)}
              </TableCell>
              <TableCell className="text-right tnum text-xs">
                {fmtMoney(GROUP_PL_TOTAL.prior, ccy)}
              </TableCell>
              <TableCell className="text-right">
                <Variance pct={GROUP_PL_TOTAL.variancePct} />
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Card>

      {/* Group flux */}
      <Card>
        <SectionTitle icon={<TrendingUp className="h-4 w-4" />}>
          Group Flux Analysis
        </SectionTitle>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Line item</TableHead>
              <TableHead className="text-right">Actual</TableHead>
              <TableHead className="text-right">Budget</TableHead>
              <TableHead className="text-right">Prior</TableHead>
              <TableHead className="text-right">Variance %</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {FLUX_LINES.map((l) => (
              <TableRow
                key={l.key}
                className={cn(l.material && "bg-warn-subtle/20")}
              >
                <TableCell className="text-xs font-medium">{l.label}</TableCell>
                <TableCell className="text-right tnum text-xs">
                  {fmtMoney(l.actual, ccy)}
                </TableCell>
                <TableCell className="text-right tnum text-xs text-muted-foreground">
                  {fmtMoney(l.budget, ccy)}
                </TableCell>
                <TableCell className="text-right tnum text-xs text-muted-foreground">
                  {fmtMoney(l.prior, ccy)}
                </TableCell>
                <TableCell className="text-right">
                  <Variance pct={l.variancePct} />
                </TableCell>
                <TableCell>
                  {l.material && (
                    <Badge variant="warn" className="uppercase tracking-wide">
                      Material
                    </Badge>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* VR-02 narratives */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <Sparkles className="h-4 w-4 text-info" />
          VR-02 Fluxion — Drafted Narratives
          <span className="font-normal normal-case text-muted-foreground">
            · human-owned final
          </span>
        </div>
        {FLUX_NARRATIVES.map((n) => (
          <Card key={n.key}>
            <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
              <CardTitle className="flex items-center gap-2 text-sm">
                {n.label}
                <Variance pct={n.variancePct} />
                <span className="text-2xs font-normal text-muted-foreground">
                  {fmtMoney(n.varianceUSD, ccy)} vs budget
                </span>
              </CardTitle>
              <div className="flex items-center gap-2">
                <ConfidenceChip score={n.confidence} />
                <TraceToSource sourceRef={`VR-02·FLUX·${n.key.toUpperCase()}`} />
              </div>
            </CardHeader>
            <div className="p-4">
              <div className="mb-1.5 flex items-center gap-1.5 text-2xs text-muted-foreground">
                <Bot className="h-3 w-3 text-info" />
                VR-02 draft — edit for tone and materiality before sign-off
              </div>
              <textarea
                value={narratives[n.key]}
                onChange={(e) =>
                  setNarratives((s) => ({ ...s, [n.key]: e.target.value }))
                }
                rows={3}
                className="w-full resize-y rounded-md border border-input bg-card p-3 text-xs leading-relaxed text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <div className="mt-2 flex items-center justify-between">
                <span className="text-2xs text-muted-foreground">
                  {narratives[n.key].length} characters ·{" "}
                  {narratives[n.key] === n.draft ? "unedited" : "edited by you"}
                </span>
                <Button
                  size="sm"
                  onClick={() =>
                    toast("Narrative signed off", {
                      description: `${n.label} commentary finalized and attached to the management pack.`,
                      tone: "ok",
                    })
                  }
                >
                  <Check className="h-3.5 w-3.5" />
                  Approve narrative
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
