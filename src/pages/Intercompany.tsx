import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  PageHeader,
  KpiTile,
  StatusChip,
  ConfidenceChip,
} from "@/components/vocab";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BreakReasonChip } from "@/components/ic/BreakReasonChip";
import {
  IC_MATRIX,
  IC_MATRIX_MAX,
  SEGMENT_CODES,
  MISMATCH_QUEUE,
  IC_BREAKDOWN,
} from "@/data/icAnalysis";
import { IC_STATS } from "@/data/intercompany";
import { fmtMoney, fmtInt, fmtPct } from "@/lib/format";
import { useCurrencyStore } from "@/lib/stores";
import { cn } from "@/lib/utils";
import type { IcBreakReason } from "@/types";
import {
  ArrowLeftRight,
  Bot,
  Grid3x3,
  AlertTriangle,
  ArrowRight,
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

const REASONS: (IcBreakReason | "All")[] = [
  "All",
  "Rate",
  "Date",
  "Account",
  "Missing entry",
];

export function Intercompany() {
  const navigate = useNavigate();
  const { ccy } = useCurrencyStore();
  const [reason, setReason] = useState<IcBreakReason | "All">("All");

  const queue = useMemo(
    () =>
      MISMATCH_QUEUE.filter(
        (p) => reason === "All" || p.breakReason === reason
      ),
    [reason]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Intercompany"
        description="640 intercompany pairs across the group. IC-03 Matchbook auto-matches the population; the 12.3% that break are queued with a cause and a proposed fix — not hunted down in spreadsheets."
        icon={<ArrowLeftRight className="h-5 w-5" />}
      />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="Mismatch Rate"
          value={fmtPct(IC_STATS.mismatchRate)}
          delta="-1.4pp vs P05"
          trend="down"
          goodWhen="down"
          accent="warn"
          icon={<AlertTriangle className="h-4 w-4" />}
        />
        <KpiTile
          label="In Queue"
          value={fmtInt(IC_BREAKDOWN.queued)}
          sublabel={`of ${fmtInt(IC_BREAKDOWN.total)} pairs`}
          accent="danger"
        />
        <KpiTile
          label="Matched"
          value={fmtPct(IC_BREAKDOWN.matched / IC_BREAKDOWN.total)}
          sublabel={`${fmtInt(IC_BREAKDOWN.matched)} pairs`}
          accent="ok"
          icon={<Bot className="h-4 w-4" />}
        />
        <KpiTile
          label="In Transit"
          value={fmtInt(IC_BREAKDOWN.inTransit)}
          sublabel="timing differences"
          accent="info"
        />
      </div>

      {/* Segment matrix */}
      <Card>
        <SectionTitle
          icon={<Grid3x3 className="h-4 w-4" />}
          action={
            <span className="text-2xs text-muted-foreground">
              Balance from row → column ({ccy})
            </span>
          }
        >
          Segment-to-Segment IC Matrix
        </SectionTitle>
        <div className="overflow-x-auto p-4">
          <table className="w-full min-w-[640px] border-collapse text-xs">
            <thead>
              <tr>
                <th className="p-1.5 text-left text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                  From ╲ To
                </th>
                {SEGMENT_CODES.map((c) => (
                  <th
                    key={c}
                    className="p-1.5 text-center text-2xs font-semibold text-muted-foreground"
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {IC_MATRIX.map((row, i) => (
                <tr key={SEGMENT_CODES[i]}>
                  <td className="p-1.5 text-2xs font-semibold text-muted-foreground">
                    {SEGMENT_CODES[i]}
                  </td>
                  {row.map((cell, j) => {
                    const intensity = cell.amountUSD / IC_MATRIX_MAX;
                    const diagonal = i === j;
                    return (
                      <td key={j} className="p-0.5">
                        <div
                          className={cn(
                            "relative flex h-12 flex-col items-center justify-center rounded-md border border-border/40 text-2xs",
                            diagonal && "opacity-40"
                          )}
                          style={{
                            backgroundColor: diagonal
                              ? "hsl(214 20% 96%)"
                              : `hsl(234 52% 46% / ${(intensity * 0.22).toFixed(3)})`,
                          }}
                          title={`${SEGMENT_CODES[i]} → ${SEGMENT_CODES[j]} · ${cell.pairs} pairs`}
                        >
                          <span className="font-medium tnum">
                            {fmtMoney(cell.amountUSD, ccy)}
                          </span>
                          {cell.mismatches > 0 && (
                            <span className="mt-0.5 inline-flex items-center gap-0.5 text-[9px] font-semibold text-danger-foreground">
                              <span className="h-1 w-1 rounded-full bg-danger" />
                              {cell.mismatches}
                            </span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center gap-3 border-t border-border/70 px-4 py-2 text-2xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-primary/20" /> Balance heat
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-danger" /> Open mismatches
          </span>
        </div>
      </Card>

      {/* Mismatch queue */}
      <Card>
        <SectionTitle
          icon={<AlertTriangle className="h-4 w-4 text-warn" />}
          action={
            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-2 text-2xs text-muted-foreground sm:flex">
                {IC_BREAKDOWN.byReason.map((r) => (
                  <span key={r.reason}>
                    {r.reason} {r.count}
                  </span>
                ))}
              </div>
              <span className="text-2xs text-muted-foreground">
                {queue.length} queued
              </span>
            </div>
          }
        >
          Mismatch Queue
        </SectionTitle>

        {/* Reason filter */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-border/60 px-3 py-2">
          {REASONS.map((r) => (
            <button
              key={r}
              onClick={() => setReason(r)}
              className={cn(
                "rounded-md border px-2 py-1 text-2xs font-medium transition-colors",
                reason === r
                  ? "border-primary/30 bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              {r}
            </button>
          ))}
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Pair</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">From</TableHead>
              <TableHead className="text-right">To</TableHead>
              <TableHead className="text-right">Variance</TableHead>
              <TableHead>Break</TableHead>
              <TableHead className="text-right">Age</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Conf.</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {queue.map((p) => (
              <TableRow
                key={p.id}
                className="cursor-pointer"
                onClick={() => navigate(`/intercompany/${p.id}`)}
              >
                <TableCell>
                  <div className="flex items-center gap-1.5 font-mono text-2xs">
                    {p.fromEntityId}
                    <ArrowRight className="h-3 w-3 text-muted-foreground" />
                    {p.toEntityId}
                  </div>
                  <div className="font-mono text-2xs text-muted-foreground">
                    {p.id}
                  </div>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {p.category}
                </TableCell>
                <TableCell className="text-right tnum text-xs">
                  {fmtMoney(p.amountFromUSD, ccy)}
                </TableCell>
                <TableCell className="text-right tnum text-xs">
                  {fmtMoney(p.amountToUSD, ccy)}
                </TableCell>
                <TableCell className="text-right tnum text-xs font-medium text-danger-foreground">
                  {fmtMoney(p.differenceUSD, ccy)}
                </TableCell>
                <TableCell>
                  {p.breakReason && <BreakReasonChip reason={p.breakReason} />}
                </TableCell>
                <TableCell className="text-right tnum text-xs">
                  {p.ageDays}d
                </TableCell>
                <TableCell>
                  <StatusChip status={p.status} />
                </TableCell>
                <TableCell className="text-right">
                  {p.confidence != null ? (
                    <ConfidenceChip score={p.confidence} showIcon={false} />
                  ) : (
                    <span className="text-2xs text-muted-foreground">—</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
