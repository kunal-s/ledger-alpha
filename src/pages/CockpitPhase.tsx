import { useParams, useNavigate } from "react-router-dom";
import {
  StatusChip,
  SeverityBadge,
  ConfidenceChip,
} from "@/components/vocab";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getPhaseDetail } from "@/data/closePlan";
import { agentsById } from "@/data/agents";
import { personName } from "@/data/people";
import { fmtPct } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  ClipboardCheck,
  ArrowLeft,
  ArrowRight,
  Bot,
  User,
  Link2,
  AlertTriangle,
} from "lucide-react";
import type { ReactNode } from "react";

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <div className="text-2xs uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="mt-0.5 text-lg font-semibold tnum">{value}</div>
    </div>
  );
}

export function CockpitPhase() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const detail = id ? getPhaseDetail(id) : undefined;

  if (!detail) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate("/cockpit")}>
          <ArrowLeft className="h-4 w-4" />
          Close Cockpit
        </Button>
        <Card className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <ClipboardCheck className="h-8 w-8 text-muted-foreground" />
          <div className="text-sm font-medium">Phase not found</div>
        </Card>
      </div>
    );
  }

  const { phase, prev, next, tasks } = detail;
  const lead = phase.leadAgentId ? agentsById[phase.leadAgentId] : undefined;

  return (
    <div className="space-y-5">
      <button
        onClick={() => navigate("/cockpit")}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Close Cockpit
      </button>

      {/* Header */}
      <Card className="p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div
              className={cn(
                "flex h-12 w-12 items-center justify-center rounded-xl text-lg font-bold",
                phase.critical
                  ? "bg-danger/10 text-danger-foreground"
                  : "bg-secondary text-foreground"
              )}
            >
              {phase.id}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-semibold tracking-tight">
                  {phase.name}
                </h1>
                <StatusChip status={phase.status} />
                {phase.critical && (
                  <span className="rounded bg-danger/10 px-1.5 py-0.5 text-2xs font-semibold uppercase tracking-wide text-danger-foreground">
                    Critical path
                  </span>
                )}
              </div>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                {phase.description}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-2xs text-muted-foreground">
                <span className="rounded bg-secondary px-1.5 py-0.5 font-medium">
                  WD{phase.wdStart}–{phase.wdEnd}
                </span>
                {lead ? (
                  <span className="inline-flex items-center gap-1">
                    <Bot className="h-3 w-3 text-info" />
                    Lead {lead.fullName}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <User className="h-3 w-3" /> Human-led
                  </span>
                )}
                {prev && (
                  <span className="inline-flex items-center gap-1">
                    <Link2 className="h-3 w-3" />
                    depends on {prev.id} · {prev.name}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-6">
            <Stat label="Tasks" value={phase.total} />
            <Stat label="Done" value={fmtPct(phase.progress)} />
            <Stat
              label="Blocked"
              value={
                <span className={phase.blocked ? "text-danger-foreground" : ""}>
                  {phase.blocked}
                </span>
              }
            />
          </div>
        </div>
        <div className="mt-4">
          <Progress
            value={phase.progress * 100}
            indicatorClassName={phase.critical ? "bg-danger" : undefined}
          />
        </div>
      </Card>

      {/* CN-01 running on Consolidation */}
      {phase.id === "I" && (
        <Card className="border-info/30 bg-info-subtle/40">
          <div className="flex items-center gap-3 p-3.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-info/10 text-info-foreground">
              <Bot className="h-4 w-4" />
            </div>
            <div className="flex-1 text-xs">
              <span className="font-semibold">CN-01 Keystone is running this phase</span>
              <span className="text-muted-foreground">
                {" "}— staging eliminations, minority interest and CTA across the
                group.
              </span>
            </div>
            <span className="flex items-center gap-1.5 text-2xs text-muted-foreground">
              <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-ok" />
              live
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate("/consolidation")}
            >
              Open Consolidation
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </Card>
      )}

      {/* Task list */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
          <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Tasks · {tasks.length}
          </CardTitle>
          <div className="flex items-center gap-2">
            {prev && (
              <Button
                size="sm"
                variant="ghost"
                className="h-7"
                onClick={() => navigate(`/cockpit/phase/${prev.id}`)}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {prev.id}
              </Button>
            )}
            {next && (
              <Button
                size="sm"
                variant="ghost"
                className="h-7"
                onClick={() => navigate(`/cockpit/phase/${next.id}`)}
              >
                {next.id}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Task</TableHead>
              <TableHead>Entity</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Due</TableHead>
              <TableHead>Depends on</TableHead>
              <TableHead>Severity</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tasks.map((t) => (
              <TableRow key={t.id}>
                <TableCell>
                  <div className="text-xs font-medium">{t.process}</div>
                  <div className="font-mono text-2xs text-muted-foreground">
                    {t.id}
                  </div>
                  {t.blockedReason && (
                    <div className="mt-0.5 inline-flex items-center gap-1 text-2xs text-danger-foreground">
                      <AlertTriangle className="h-3 w-3" />
                      {t.blockedReason}
                    </div>
                  )}
                </TableCell>
                <TableCell className="font-mono text-2xs text-muted-foreground">
                  {t.entityId}
                </TableCell>
                <TableCell>
                  {t.ownerType === "agent" ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="flex h-5 w-5 items-center justify-center rounded bg-info-subtle text-info-foreground">
                        <Bot className="h-3 w-3" />
                      </span>
                      <span className="text-2xs font-medium">{t.ownerId}</span>
                      {t.confidence != null && (
                        <ConfidenceChip score={t.confidence} showIcon={false} />
                      )}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-2xs">
                      <User className="h-3 w-3 text-muted-foreground" />
                      {personName(t.ownerId)}
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  <StatusChip status={t.status} />
                </TableCell>
                <TableCell className="text-2xs text-muted-foreground">
                  {t.dueLabel}
                </TableCell>
                <TableCell>
                  {t.dependsOn.length ? (
                    <div className="flex flex-wrap gap-1">
                      {t.dependsOn.map((d) => (
                        <button
                          key={d}
                          onClick={() => navigate(`/cockpit/phase/${d}`)}
                          className="rounded bg-secondary px-1.5 py-0.5 text-2xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                        >
                          ← {d}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <span className="text-2xs text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell>
                  <SeverityBadge severity={t.severity} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
