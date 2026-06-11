import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  PageHeader,
  KpiTile,
  StatusChip,
  ConfidenceChip,
} from "@/components/vocab";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RiskTierBadge } from "@/components/recon/RiskTierBadge";
import {
  SURFACED_RECONS,
  RECON_STATS,
  RECONCILIATIONS,
} from "@/data/reconciliations";
import { agentName } from "@/data/agents";
import { personName } from "@/data/people";
import { fmtMoney, fmtInt, fmtPct } from "@/lib/format";
import { useCurrencyStore } from "@/lib/stores";
import { cn } from "@/lib/utils";
import type { ReconRiskTier } from "@/types";
import {
  Scale,
  Bot,
  Search,
  Bookmark,
  Plus,
  ShieldCheck,
} from "lucide-react";

type SavedView = "all" | "exceptions" | "high" | "mine" | "auto";

const SAVED_VIEWS: { id: SavedView; label: string; hint: string }[] = [
  { id: "all", label: "Surfaced", hint: "Actionable + sample" },
  { id: "exceptions", label: "Open exceptions", hint: "Exception & escalated" },
  { id: "high", label: "High risk", hint: "High-tier only" },
  { id: "auto", label: "Auto-certified", hint: "Agent-certified" },
];

const TIERS: (ReconRiskTier | "All")[] = ["All", "High", "Medium", "Low"];

export function Reconciliations() {
  const navigate = useNavigate();
  const { ccy } = useCurrencyStore();
  const [view, setView] = useState<SavedView>("all");
  const [tier, setTier] = useState<ReconRiskTier | "All">("All");
  const [type, setType] = useState<string>("All");
  const [q, setQ] = useState("");

  const accountTypes = useMemo(
    () => ["All", ...Array.from(new Set(RECONCILIATIONS.map((r) => r.accountType)))],
    []
  );

  const rows = useMemo(() => {
    let base =
      view === "auto"
        ? RECONCILIATIONS.filter((r) => r.status === "auto-certified").slice(0, 40)
        : view === "exceptions"
        ? RECONCILIATIONS.filter(
            (r) => r.status === "exception" || r.status === "escalated"
          ).slice(0, 40)
        : view === "high"
        ? RECONCILIATIONS.filter((r) => r.riskTier === "High").slice(0, 40)
        : SURFACED_RECONS;

    return base.filter(
      (r) =>
        (tier === "All" || r.riskTier === tier) &&
        (type === "All" || r.accountType === type) &&
        (q === "" ||
          r.refId.toLowerCase().includes(q.toLowerCase()) ||
          r.account.toLowerCase().includes(q.toLowerCase()) ||
          r.entityId.toLowerCase().includes(q.toLowerCase()))
    );
  }, [view, tier, type, q]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reconciliations"
        description="Balance-sheet account reconciliations across 214 entities. RX-01 Reconciler auto-certifies routine accounts; the controller triages only what the agent escalates."
        icon={<Scale className="h-5 w-5" />}
        actions={
          <Button
            variant="outline"
            onClick={() =>
              import("@/lib/toast").then((m) =>
                m.toast("View saved", {
                  description: "Current filters saved as a personal view.",
                  tone: "ok",
                })
              )
            }
          >
            <Plus className="h-4 w-4" />
            Save view
          </Button>
        }
      />

      {/* Dashboard header */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="Auto-certified"
          value={fmtPct(RECON_STATS.autoCertRate)}
          delta="+2.1pp vs P05"
          trend="up"
          goodWhen="up"
          accent="ok"
          icon={<ShieldCheck className="h-4 w-4" />}
          sublabel={`${fmtInt(RECON_STATS.autoCertified)} accounts`}
        />
        <KpiTile
          label="Low Risk"
          value={fmtInt(RECON_STATS.low)}
          sublabel="routine · auto"
          accent="ok"
        />
        <KpiTile
          label="Medium Risk"
          value={fmtInt(RECON_STATS.medium)}
          sublabel="review queue"
          accent="warn"
        />
        <KpiTile
          label="High Risk"
          value={fmtInt(RECON_STATS.high)}
          sublabel={`${fmtInt(RECON_STATS.escalated)} escalated`}
          accent="danger"
          onClick={() => setView("high")}
        />
      </div>

      {/* Saved views */}
      <div className="flex flex-wrap items-center gap-2">
        <Bookmark className="h-3.5 w-3.5 text-muted-foreground" />
        {SAVED_VIEWS.map((v) => (
          <button
            key={v.id}
            onClick={() => setView(v.id)}
            title={v.hint}
            className={cn(
              "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
              view === v.id
                ? "border-primary/30 bg-primary/10 text-primary"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            {v.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search recon, account, entity…"
            className="h-8 w-64 pl-8"
          />
        </div>
        <div className="flex items-center rounded-md border border-input bg-background p-0.5">
          {TIERS.map((t) => (
            <button
              key={t}
              onClick={() => setTier(t)}
              className={cn(
                "rounded px-2.5 py-1 text-xs font-medium transition-colors",
                tier === t
                  ? "bg-secondary text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="h-8 w-44">
            <SelectValue placeholder="Account type" />
          </SelectTrigger>
          <SelectContent>
            {accountTypes.map((t) => (
              <SelectItem key={t} value={t}>
                {t === "All" ? "All account types" : t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-2xs text-muted-foreground">
          {rows.length} reconciliations
        </span>
      </div>

      {/* Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Reconciliation</TableHead>
              <TableHead>Account</TableHead>
              <TableHead>Entity</TableHead>
              <TableHead className="text-right">Balance</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aged</TableHead>
              <TableHead className="text-right">Oldest</TableHead>
              <TableHead>Risk</TableHead>
              <TableHead>Certified by</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow
                key={r.id}
                className="cursor-pointer"
                onClick={() => navigate(`/reconciliations/${r.id}`)}
              >
                <TableCell className="font-mono text-2xs">{r.refId}</TableCell>
                <TableCell className="text-xs">{r.account}</TableCell>
                <TableCell className="font-mono text-2xs text-muted-foreground">
                  {r.entityId}
                </TableCell>
                <TableCell className="text-right tnum text-xs">
                  {fmtMoney(r.glBalanceUSD, ccy)}
                </TableCell>
                <TableCell>
                  <StatusChip status={r.status} />
                </TableCell>
                <TableCell className="text-right tnum text-xs">
                  {r.agedItems}
                </TableCell>
                <TableCell className="text-right tnum text-xs">
                  {r.oldestItemDays > 0 ? `${r.oldestItemDays}d` : "—"}
                </TableCell>
                <TableCell>
                  <RiskTierBadge tier={r.riskTier} />
                </TableCell>
                <TableCell>
                  {r.agentId ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="flex h-5 w-5 items-center justify-center rounded bg-info-subtle text-info-foreground">
                        <Bot className="h-3 w-3" />
                      </span>
                      <span className="text-2xs font-medium">{agentName(r.agentId)}</span>
                      {r.confidence != null && (
                        <ConfidenceChip score={r.confidence} showIcon={false} />
                      )}
                    </span>
                  ) : (
                    <span className="text-2xs text-muted-foreground">
                      {personName(r.preparer)}
                    </span>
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
