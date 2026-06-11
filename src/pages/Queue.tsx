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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getQueueForRole, type QueueItem, type QueueKind } from "@/data/queue";
import { AGENTS, agentName } from "@/data/agents";
import { personName } from "@/data/people";
import { useRoleStore, useCurrencyStore } from "@/lib/stores";
import { fmtMoney, fmtInt } from "@/lib/format";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  ListChecks,
  Bot,
  User,
  Search,
  Check,
  Users,
  Sparkles,
  ChevronDown,
  Inbox,
} from "lucide-react";

const KIND_LABEL: Record<QueueKind, string> = {
  task: "Task",
  journal: "Journal",
  recon: "Recon",
  ic: "IC",
};

const KINDS: (QueueKind | "All")[] = ["All", "task", "journal", "recon", "ic"];

function Owner({ id, type }: { id: string; type: "agent" | "human" }) {
  if (type === "agent") {
    return (
      <span className="inline-flex items-center gap-1.5">
        <span className="flex h-5 w-5 items-center justify-center rounded bg-info-subtle text-info-foreground">
          <Bot className="h-3 w-3" />
        </span>
        <span className="text-2xs font-medium">{agentName(id)}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-2xs">
      <User className="h-3 w-3 text-muted-foreground" />
      {id === "INTERFACE" ? "Interface" : personName(id)}
    </span>
  );
}

export function Queue() {
  const navigate = useNavigate();
  const role = useRoleStore((s) => s.role);
  const { ccy } = useCurrencyStore();

  const items = useMemo(() => getQueueForRole(role), [role]);

  const [kind, setKind] = useState<QueueKind | "All">("All");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const filtered = useMemo(
    () =>
      items
        .filter(
          (i) =>
            (kind === "All" || i.kind === kind) &&
            (q === "" ||
              i.id.toLowerCase().includes(q.toLowerCase()) ||
              i.entityId.toLowerCase().includes(q.toLowerCase()) ||
              i.type.toLowerCase().includes(q.toLowerCase()))
        )
        .slice(0, 60),
    [items, kind, q]
  );

  const fourEyes = items.find((i) => i.fourEyes);
  const fourEyesCount = items.filter((i) => i.fourEyes).length;

  const toggle = (uid: string) =>
    setSelected((s) => {
      const n = new Set(s);
      n.has(uid) ? n.delete(uid) : n.add(uid);
      return n;
    });
  const allVisibleSelected =
    filtered.length > 0 && filtered.every((i) => selected.has(i.uid));
  const toggleAll = () =>
    setSelected((s) => {
      const n = new Set(s);
      if (allVisibleSelected) filtered.forEach((i) => n.delete(i.uid));
      else filtered.forEach((i) => n.add(i.uid));
      return n;
    });

  const bulkApprove = () => {
    toast("Items approved", {
      description: `${selected.size} item(s) approved and routed to posting as ${role}.`,
      tone: "ok",
    });
    setSelected(new Set());
  };
  const bulkAssign = (agentLabel: string) => {
    toast("Assigned to agent", {
      description: `${selected.size} item(s) assigned to ${agentLabel}.`,
      tone: "info",
    });
    setSelected(new Set());
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Close Queue"
        description="Your personal inbox of tasks, journals, reconciliations and intercompany breaks. Switch role in the top bar to re-scope the queue."
        icon={<ListChecks className="h-5 w-5" />}
        badge={
          <Badge variant="info" className="gap-1">
            <User className="h-3 w-3" />
            Acting as {role}
          </Badge>
        }
      />

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="In Your Queue"
          value={fmtInt(items.length)}
          sublabel={role}
          accent="info"
          icon={<Inbox className="h-4 w-4" />}
        />
        <KpiTile
          label="Four-eyes Pending"
          value={fmtInt(fourEyesCount)}
          sublabel="above materiality"
          accent="danger"
          icon={<Users className="h-4 w-4" />}
        />
        <KpiTile
          label="Agent-prepared"
          value={fmtInt(items.filter((i) => i.ownerType === "agent").length)}
          sublabel="ready to approve"
          accent="ok"
          icon={<Bot className="h-4 w-4" />}
        />
        <KpiTile
          label="Tasks / JEs / Recons / IC"
          value={
            <span className="text-base">
              {fmtInt(items.filter((i) => i.kind === "task").length)}/
              {fmtInt(items.filter((i) => i.kind === "journal").length)}/
              {fmtInt(items.filter((i) => i.kind === "recon").length)}/
              {fmtInt(items.filter((i) => i.kind === "ic").length)}
            </span>
          }
        />
      </div>

      {/* Four-eyes pending banner */}
      {fourEyes && (
        <Card className="border-danger/30 bg-danger-subtle/40">
          <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-danger/10 text-danger-foreground">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold">
                  Four-eyes approval pending
                  <Badge variant="danger">Above materiality</Badge>
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  <span className="font-mono">{fourEyes.id}</span> · {fourEyes.type}{" "}
                  · {fourEyes.entityId} ·{" "}
                  <span className="font-medium text-foreground">
                    {fmtMoney(fourEyes.materialityUSD, ccy)}
                  </span>{" "}
                  requires your sign-off.
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button variant="outline" onClick={() => navigate(fourEyes.route)}>
                Open
              </Button>
              <Button
                onClick={() =>
                  toast("Approved under four-eyes", {
                    description: `${fourEyes.id} approved by ${role} and released.`,
                    tone: "ok",
                  })
                }
              >
                <Check className="h-4 w-4" />
                Approve
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Filters + bulk actions */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search id, entity, type…"
            className="h-8 w-60 pl-8"
          />
        </div>
        <div className="flex items-center rounded-md border border-input bg-background p-0.5">
          {KINDS.map((k) => (
            <button
              key={k}
              onClick={() => setKind(k)}
              className={cn(
                "rounded px-2.5 py-1 text-xs font-medium transition-colors",
                kind === k
                  ? "bg-secondary text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {k === "All" ? "All" : KIND_LABEL[k as QueueKind]}
            </button>
          ))}
        </div>
        <span className="text-2xs text-muted-foreground">
          {filtered.length} shown
        </span>

        <div className="ml-auto flex items-center gap-2">
          {selected.size > 0 && (
            <>
              <span className="text-2xs font-medium text-muted-foreground">
                {selected.size} selected
              </span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Sparkles className="h-3.5 w-3.5" />
                    Assign to agent
                    <ChevronDown className="h-3.5 w-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Route to agent</DropdownMenuLabel>
                  {AGENTS.filter((a) => a.maturity === "Production").map((a) => (
                    <DropdownMenuItem
                      key={a.id}
                      onClick={() => bulkAssign(a.fullName)}
                    >
                      <Bot className="h-3.5 w-3.5 text-info" />
                      {a.fullName}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <Button size="sm" onClick={bulkApprove}>
                <Check className="h-3.5 w-3.5" />
                Approve {selected.size}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Queue table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={toggleAll}
                  className="h-3.5 w-3.5 cursor-pointer accent-primary"
                />
              </TableHead>
              <TableHead>Item</TableHead>
              <TableHead>Phase</TableHead>
              <TableHead>Entity</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Due</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Conf.</TableHead>
              <TableHead className="text-right">Materiality</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((i) => (
              <TableRow
                key={i.uid}
                className={cn("cursor-pointer", i.fourEyes && "bg-danger-subtle/20")}
                onClick={() => navigate(i.route)}
              >
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={selected.has(i.uid)}
                    onChange={() => toggle(i.uid)}
                    className="h-3.5 w-3.5 cursor-pointer accent-primary"
                  />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="outline" className="px-1">
                      {KIND_LABEL[i.kind]}
                    </Badge>
                    <span className="font-mono text-2xs font-medium">{i.id}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span className="flex h-5 w-5 items-center justify-center rounded bg-secondary text-2xs font-bold">
                    {i.phase}
                  </span>
                </TableCell>
                <TableCell className="font-mono text-2xs text-muted-foreground">
                  {i.entityId}
                </TableCell>
                <TableCell className="text-xs">{i.type}</TableCell>
                <TableCell className="text-right text-2xs tabular-nums text-muted-foreground">
                  WD{i.dueWd}
                </TableCell>
                <TableCell>
                  <Owner id={i.ownerId} type={i.ownerType} />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5">
                    <StatusChip status={i.status} />
                    {i.fourEyes && (
                      <span
                        className="inline-flex items-center gap-0.5 text-2xs font-semibold text-danger-foreground"
                        title="Four-eyes required"
                      >
                        <Users className="h-3 w-3" />
                        4E
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  {i.confidence != null ? (
                    <ConfidenceChip score={i.confidence} showIcon={false} />
                  ) : (
                    <span className="text-2xs text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="text-right tnum text-xs">
                  {fmtMoney(i.materialityUSD, ccy)}
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 px-2 text-2xs"
                    onClick={() =>
                      toast("Assigned to agent", {
                        description: `${i.id} routed to ${i.kind === "ic" ? "IC-03 Matchbook" : i.kind === "recon" ? "RX-01 Reconciler" : "JE-04 Scribe"} for preparation.`,
                        tone: "info",
                      })
                    }
                  >
                    Assign
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {!filtered.length && (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <Inbox className="h-7 w-7 text-muted-foreground" />
            <div className="text-sm font-medium">Queue clear</div>
            <div className="text-xs text-muted-foreground">
              Nothing matches for {role} with these filters.
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
