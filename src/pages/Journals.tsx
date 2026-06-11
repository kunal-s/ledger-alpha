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
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  JOURNALS,
  JE_STATS,
  SURFACED_JOURNALS,
} from "@/data/journals";
import { agentName } from "@/data/agents";
import { personName } from "@/data/people";
import { fmtMoney, fmtInt, fmtFunctional } from "@/lib/format";
import { useCurrencyStore } from "@/lib/stores";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { JeType } from "@/types";
import {
  BookOpenText,
  Bot,
  User,
  Search,
  Bookmark,
  Plus,
  ShieldCheck,
  FileEdit,
} from "lucide-react";

type View = "surfaced" | "review" | "accruals" | "manual" | "posted";
const VIEWS: { id: View; label: string }[] = [
  { id: "surfaced", label: "Surfaced" },
  { id: "review", label: "Needs review" },
  { id: "accruals", label: "Accruals" },
  { id: "manual", label: "Manual" },
  { id: "posted", label: "Posted" },
];

const TYPES: (JeType | "All")[] = [
  "All",
  "Recurring",
  "Accrual",
  "Manual",
  "Reclass",
  "Topside",
];

function PreparedBy({
  agentId,
  preparer,
}: {
  agentId?: string;
  preparer: string;
}) {
  if (agentId) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <span className="flex h-5 w-5 items-center justify-center rounded bg-info-subtle text-info-foreground">
          <Bot className="h-3 w-3" />
        </span>
        <span className="text-2xs font-medium">{agentName(agentId)}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-2xs">
      <User className="h-3 w-3 text-muted-foreground" />
      {preparer === "INTERFACE" ? "Interface" : personName(preparer)}
    </span>
  );
}

export function Journals() {
  const navigate = useNavigate();
  const { ccy } = useCurrencyStore();
  const [view, setView] = useState<View>("surfaced");
  const [type, setType] = useState<JeType | "All">("All");
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const base =
      view === "review"
        ? JOURNALS.filter(
            (j) => j.status === "review" || j.status === "pending"
          ).slice(0, 60)
        : view === "accruals"
        ? JOURNALS.filter((j) => j.jeType === "Accrual").slice(0, 60)
        : view === "manual"
        ? JOURNALS.filter((j) => j.source === "manual").slice(0, 60)
        : view === "posted"
        ? JOURNALS.filter((j) => j.status === "posted").slice(0, 60)
        : SURFACED_JOURNALS;

    return base.filter(
      (j) =>
        (type === "All" || j.jeType === type) &&
        (q === "" ||
          j.refId.toLowerCase().includes(q.toLowerCase()) ||
          j.account.toLowerCase().includes(q.toLowerCase()) ||
          j.entityId.toLowerCase().includes(q.toLowerCase()) ||
          j.description.toLowerCase().includes(q.toLowerCase()))
    );
  }, [view, type, q]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Journal Entries"
        description="6,200 journals this close — agents draft with evidence attached; humans approve at materiality. JE-04 Scribe and AC-02 Accrual prepare the routine population."
        icon={<BookOpenText className="h-5 w-5" />}
        actions={
          <Button
            variant="outline"
            onClick={() =>
              toast("View saved", {
                description: "Current filters saved as a personal view.",
                tone: "ok",
              })
            }
          >
            <Plus className="h-4 w-4" />
            Save view
          </Button>
        }
      />

      {/* Header stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="Automated"
          value={`${JE_STATS.automatedPct.toFixed(1)}%`}
          delta="+0.8pp vs P05"
          trend="up"
          goodWhen="up"
          accent="ok"
          icon={<ShieldCheck className="h-4 w-4" />}
        />
        <KpiTile
          label="Manual This Close"
          value={fmtInt(JE_STATS.manual)}
          sublabel="human-prepared"
          accent="warn"
          icon={<FileEdit className="h-4 w-4" />}
          onClick={() => setView("manual")}
        />
        <KpiTile
          label="Total JEs"
          value={fmtInt(JE_STATS.total)}
          sublabel={`${fmtInt(JE_STATS.posted)} posted`}
          accent="info"
        />
        <KpiTile
          label="Pending Review"
          value={fmtInt(JE_STATS.pending)}
          sublabel="awaiting approval"
          accent="warn"
          onClick={() => setView("review")}
        />
      </div>

      {/* Saved views */}
      <div className="flex flex-wrap items-center gap-2">
        <Bookmark className="h-3.5 w-3.5 text-muted-foreground" />
        {VIEWS.map((v) => (
          <button
            key={v.id}
            onClick={() => setView(v.id)}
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
            placeholder="Search JE, account, entity…"
            className="h-8 w-64 pl-8"
          />
        </div>
        <div className="flex items-center rounded-md border border-input bg-background p-0.5">
          {TYPES.map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={cn(
                "rounded px-2 py-1 text-xs font-medium transition-colors",
                type === t
                  ? "bg-secondary text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <span className="text-2xs text-muted-foreground">
          {rows.length} journals
        </span>
      </div>

      {/* Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Journal</TableHead>
              <TableHead>Entity</TableHead>
              <TableHead>Account</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Prepared by</TableHead>
              <TableHead className="text-right">Conf.</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((j) => (
              <TableRow
                key={j.id}
                className="cursor-pointer"
                onClick={() => navigate(`/journals/${j.id}`)}
              >
                <TableCell>
                  <div className="font-mono text-2xs font-medium">{j.refId}</div>
                  <div className="max-w-[180px] truncate text-2xs text-muted-foreground">
                    {j.description}
                  </div>
                </TableCell>
                <TableCell className="font-mono text-2xs text-muted-foreground">
                  {j.entityId}
                </TableCell>
                <TableCell className="text-xs">{j.account}</TableCell>
                <TableCell className="text-right">
                  <div className="tnum text-xs font-medium">
                    {fmtMoney(j.amountUSD, ccy)}
                  </div>
                  <div className="tnum text-2xs text-muted-foreground">
                    {fmtFunctional(j.amountFunctional, j.functionalCcy)}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{j.jeType}</Badge>
                </TableCell>
                <TableCell>
                  <PreparedBy agentId={j.agentId} preparer={j.preparer} />
                </TableCell>
                <TableCell className="text-right">
                  {j.confidence != null ? (
                    <ConfidenceChip score={j.confidence} showIcon={false} />
                  ) : (
                    <span className="text-2xs text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell>
                  <StatusChip status={j.status} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
