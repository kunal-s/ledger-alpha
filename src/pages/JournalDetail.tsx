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
import { getJournalDetail } from "@/data/journalDetail";
import { agentName } from "@/data/agents";
import { personName, peopleById } from "@/data/people";
import { fmtMoney, fmtFunctional } from "@/lib/format";
import { useCurrencyStore } from "@/lib/stores";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  BookOpenText,
  ArrowLeft,
  Bot,
  User,
  Check,
  X,
  Users,
  BookMarked,
  FileText,
  History,
  ScrollText,
} from "lucide-react";
import type { ReactNode } from "react";

const EV_ICON = {
  policy: BookMarked,
  source: FileText,
  comparator: History,
} as const;

function HeaderStat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-2xs uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="mt-0.5">{children}</div>
    </div>
  );
}

export function JournalDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { ccy } = useCurrencyStore();
  const detail = id ? getJournalDetail(id) : undefined;

  if (!detail) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate("/journals")}>
          <ArrowLeft className="h-4 w-4" />
          Journal Entries
        </Button>
        <Card className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <BookOpenText className="h-8 w-8 text-muted-foreground" />
          <div className="text-sm font-medium">Journal not found</div>
        </Card>
      </div>
    );
  }

  const { je, lines, evidence, approval } = detail;
  const totalDebit = lines.reduce((s, l) => s + l.debit, 0);
  const totalCredit = lines.reduce((s, l) => s + l.credit, 0);
  const balanced = Math.abs(totalDebit - totalCredit) < 0.01;

  return (
    <div className="space-y-5">
      <button
        onClick={() => navigate("/journals")}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Journal Entries
      </button>

      {/* Header */}
      <Card className="p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-foreground">
              <ScrollText className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-mono text-base font-semibold tracking-tight">
                  {je.refId}
                </h1>
                <StatusChip status={je.status} />
                <Badge variant="outline">{je.jeType}</Badge>
              </div>
              <div className="mt-1 text-sm text-muted-foreground">
                {je.description} · {je.entityId} · {je.account}
              </div>
              <div className="mt-2 flex items-center gap-2 text-2xs text-muted-foreground">
                {je.agentId ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded bg-info-subtle text-info-foreground">
                      <Bot className="h-3 w-3" />
                    </span>
                    Drafted by {agentName(je.agentId)}
                    {je.confidence != null && (
                      <ConfidenceChip score={je.confidence} showIcon={false} />
                    )}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <User className="h-3 w-3" />
                    Prepared by{" "}
                    {je.preparer === "INTERFACE"
                      ? "Interface"
                      : personName(je.preparer)}
                  </span>
                )}
                · {je.postedLabel}
                <TraceToSource sourceRef={je.sourceRef} />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-5">
            <HeaderStat label={`Amount (${ccy})`}>
              <span className="text-lg font-semibold tnum">
                {fmtMoney(je.amountUSD, ccy)}
              </span>
            </HeaderStat>
            <HeaderStat label={`Functional (${je.functionalCcy})`}>
              <span className="text-lg font-semibold tnum text-muted-foreground">
                {fmtFunctional(je.amountFunctional, je.functionalCcy)}
              </span>
            </HeaderStat>
          </div>
        </div>
      </Card>

      {/* Four-eyes approval */}
      {approval.required && (
        <Card
          className={cn(
            "border-warn/30 bg-warn-subtle/40",
            approval.aboveThreshold && "border-danger/30 bg-danger-subtle/40"
          )}
        >
          <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card text-foreground">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold">
                  {je.agentId ? `${agentName(je.agentId)} draft` : "Manual draft"}{" "}
                  awaiting approval
                  <Badge
                    variant={approval.aboveThreshold ? "danger" : "warn"}
                    className="gap-1"
                  >
                    {approval.aboveThreshold ? "Above" : "At/Below"} materiality
                  </Badge>
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  {approval.aboveThreshold
                    ? `Above USD ${(approval.thresholdUSD / 1000).toFixed(0)}K — four-eyes review required.`
                    : `Within USD ${(approval.thresholdUSD / 1000).toFixed(0)}K threshold.`}{" "}
                  Assigned to{" "}
                  <span className="font-medium text-foreground">
                    {personName(approval.approverId)}
                  </span>{" "}
                  ({peopleById[approval.approverId]?.title}).
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="outline"
                onClick={() =>
                  toast("Journal rejected", {
                    description: `${je.refId} returned to ${je.agentId ? agentName(je.agentId) : "preparer"} for rework.`,
                    tone: "danger",
                  })
                }
              >
                <X className="h-4 w-4" />
                Reject
              </Button>
              <Button
                onClick={() =>
                  toast("Journal approved & posted", {
                    description: `${je.refId} approved by ${personName(approval.approverId)} under four-eyes control and posted to the ledger.`,
                    tone: "ok",
                  })
                }
              >
                <Check className="h-4 w-4" />
                Approve &amp; post
              </Button>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Draft lines */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
            <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Draft Lines
            </CardTitle>
            <span
              className={cn(
                "inline-flex items-center gap-1 text-2xs font-medium",
                balanced ? "text-ok-foreground" : "text-danger-foreground"
              )}
            >
              <Check className="h-3 w-3" />
              {balanced ? "Balanced" : "Out of balance"}
            </span>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Account</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Debit</TableHead>
                <TableHead className="text-right">Credit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lines.map((l, i) => (
                <TableRow key={i}>
                  <TableCell className="text-xs font-medium">{l.account}</TableCell>
                  <TableCell className="text-2xs text-muted-foreground">
                    {l.description}
                  </TableCell>
                  <TableCell className="text-right tnum text-xs">
                    {l.debit ? fmtFunctional(l.debit, je.functionalCcy) : "—"}
                  </TableCell>
                  <TableCell className="text-right tnum text-xs">
                    {l.credit ? fmtFunctional(l.credit, je.functionalCcy) : "—"}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow className="border-t-2 border-border font-semibold">
                <TableCell colSpan={2} className="text-xs">
                  Total
                </TableCell>
                <TableCell className="text-right tnum text-xs">
                  {fmtFunctional(totalDebit, je.functionalCcy)}
                </TableCell>
                <TableCell className="text-right tnum text-xs">
                  {fmtFunctional(totalCredit, je.functionalCcy)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </Card>

        {/* Evidence */}
        <Card>
          <CardHeader className="border-b border-border/70 py-2.5">
            <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Evidence
            </CardTitle>
          </CardHeader>
          <div className="divide-y divide-border/60">
            {evidence.map((e) => {
              const Icon = EV_ICON[e.kind];
              return (
                <div key={e.kind} className="p-3.5">
                  <div className="flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-md bg-secondary text-muted-foreground">
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <span className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {e.label}
                    </span>
                  </div>
                  <div className="mt-1.5 font-mono text-xs font-medium">{e.ref}</div>
                  <p className="mt-0.5 text-2xs text-muted-foreground">{e.detail}</p>
                  <TraceToSource sourceRef={e.ref} label="Open evidence" className="mt-1.5" />
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
