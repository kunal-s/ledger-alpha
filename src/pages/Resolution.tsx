import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader, KpiTile, StatusChip } from "@/components/vocab";
import { Card } from "@/components/ui/card";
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
import { ChannelChip } from "@/components/resolution/ChannelChip";
import { CASES, RESOLUTION_STATS, type CaseType, type CaseStatus } from "@/data/resolution";
import { personName } from "@/data/people";
import { fmtMoney } from "@/lib/format";
import { useCurrencyStore } from "@/lib/stores";
import { cn } from "@/lib/utils";
import {
  MessagesSquare,
  Search,
  Inbox,
  Clock,
  CheckCircle2,
  Send,
} from "lucide-react";

const TYPES: (CaseType | "All")[] = [
  "All",
  "Recon break",
  "IC mismatch",
  "JE query",
  "GR/IR",
  "Other",
];
const STATUSES: (CaseStatus | "All")[] = [
  "All",
  "open",
  "awaiting-vendor",
  "awaiting-internal",
  "escalated",
  "resolved",
];

export function Resolution() {
  const navigate = useNavigate();
  const { ccy } = useCurrencyStore();
  const [type, setType] = useState<CaseType | "All">("All");
  const [status, setStatus] = useState<CaseStatus | "All">("All");
  const [q, setQ] = useState("");

  const rows = useMemo(
    () =>
      CASES.filter(
        (c) =>
          (type === "All" || c.type === type) &&
          (status === "All" || c.status === status) &&
          (q === "" ||
            c.id.toLowerCase().includes(q.toLowerCase()) ||
            c.entityId.toLowerCase().includes(q.toLowerCase()) ||
            c.counterparty.toLowerCase().includes(q.toLowerCase()) ||
            c.linkedExceptionId.toLowerCase().includes(q.toLowerCase()))
      ).sort(
        (a, b) =>
          Number(a.status === "resolved") - Number(b.status === "resolved") ||
          b.amountUSD - a.amountUSD
      ),
    [type, status, q]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Resolution Hub"
        description="Close the loop on exceptions with the outside world. Agents diagnose and draft the outreach; humans approve and send; every channel-tagged interaction is logged to the glass box."
        icon={<MessagesSquare className="h-5 w-5" />}
        badge={
          <span className="inline-flex items-center gap-1 rounded-md bg-warn-subtle px-2 py-0.5 text-2xs font-semibold text-warn-foreground">
            <Inbox className="h-3 w-3" />
            {RESOLUTION_STATS.open} open
          </span>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="Open Cases"
          value={`${RESOLUTION_STATS.open}`}
          accent="warn"
          icon={<Inbox className="h-4 w-4" />}
        />
        <KpiTile
          label="Awaiting Vendor"
          value={`${RESOLUTION_STATS.awaitingVendor}`}
          sublabel="outbound sent"
          accent="warn"
          icon={<Send className="h-4 w-4" />}
        />
        <KpiTile
          label="Escalated"
          value={`${RESOLUTION_STATS.escalated}`}
          accent="danger"
          icon={<Clock className="h-4 w-4" />}
        />
        <KpiTile
          label="Resolved"
          value={`${RESOLUTION_STATS.resolved}`}
          sublabel="this close"
          accent="ok"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search case, entity, counterparty…"
            className="h-8 w-64 pl-8"
          />
        </div>
        <Select value={type} onValueChange={(v) => setType(v as CaseType | "All")}>
          <SelectTrigger className="h-8 w-40">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            {TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {t === "All" ? "All types" : t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={status}
          onValueChange={(v) => setStatus(v as CaseStatus | "All")}
        >
          <SelectTrigger className="h-8 w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {s === "All" ? "All statuses" : s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-2xs text-muted-foreground">{rows.length} cases</span>
      </div>

      {/* Case table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Case</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Linked exception</TableHead>
              <TableHead>Entity</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Counterparty</TableHead>
              <TableHead>Channels</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Age</TableHead>
              <TableHead>Owner</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((c) => (
              <TableRow
                key={c.id}
                className={cn("cursor-pointer", c.status === "resolved" && "opacity-70")}
                onClick={() => navigate(`/resolution/${c.id}`)}
              >
                <TableCell className="font-mono text-2xs font-medium">
                  {c.id}
                </TableCell>
                <TableCell className="text-xs">{c.type}</TableCell>
                <TableCell className="font-mono text-2xs text-muted-foreground">
                  {c.linkedExceptionId}
                </TableCell>
                <TableCell className="font-mono text-2xs">{c.entityId}</TableCell>
                <TableCell className="text-right tnum text-xs font-medium">
                  {fmtMoney(c.amountUSD, ccy)}
                </TableCell>
                <TableCell className="max-w-[150px] truncate text-xs text-muted-foreground">
                  {c.counterparty}
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    {c.channels.map((ch) => (
                      <ChannelChip key={ch} channel={ch} iconOnly />
                    ))}
                  </div>
                </TableCell>
                <TableCell>
                  <StatusChip status={c.status} />
                </TableCell>
                <TableCell className="text-right tnum text-xs">
                  {c.ageDays}d
                </TableCell>
                <TableCell className="text-2xs text-muted-foreground">
                  {personName(c.ownerId)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
