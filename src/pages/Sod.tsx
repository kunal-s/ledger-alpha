import { PageHeader, KpiTile, SeverityBadge, StatusChip } from "@/components/vocab";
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
  SOD_USERS,
  DUTIES,
  SOD_CONFLICTS,
  SOD_STATS,
  hasConflict,
} from "@/data/sod";
import { personName } from "@/data/people";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { TaskSeverity } from "@/types";
import {
  UserCheck,
  Bot,
  Check,
  AlertTriangle,
  ShieldCheck,
  CalendarClock,
} from "lucide-react";

export function Sod() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Segregation of Duties"
        description="Agents are privileged users in the SoD matrix, just like humans. Incompatible duties are flagged, mitigated by compensating controls, and reviewed quarterly."
        icon={<UserCheck className="h-5 w-5" />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="Privileged Users"
          value={`${SOD_STATS.users}`}
          sublabel="agents in matrix"
          accent="info"
          icon={<Bot className="h-4 w-4" />}
        />
        <KpiTile
          label="Conflicts"
          value={`${SOD_STATS.conflicts}`}
          sublabel={`${SOD_STATS.unmitigated} unmitigated`}
          accent="warn"
          icon={<AlertTriangle className="h-4 w-4" />}
        />
        <KpiTile
          label="Reviews Current"
          value={`${SOD_STATS.current}/${SOD_STATS.users}`}
          accent="ok"
          icon={<ShieldCheck className="h-4 w-4" />}
        />
        <KpiTile
          label="Reviews Overdue"
          value={`${SOD_STATS.overdue}`}
          sublabel="needs attention"
          accent="danger"
        />
      </div>

      {/* SoD matrix */}
      <Card>
        <CardHeader className="border-b border-border/70 py-2.5">
          <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            SoD Matrix — Agents as Privileged Users
          </CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-border/70">
                <th className="px-3 py-2 text-left text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                  User
                </th>
                {DUTIES.map((d) => (
                  <th
                    key={d}
                    className="px-2 py-2 text-center text-2xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    {d}
                  </th>
                ))}
                <th className="px-3 py-2 text-center text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Conflict
                </th>
              </tr>
            </thead>
            <tbody>
              {SOD_USERS.map((u) => {
                const conflicted = SOD_CONFLICTS.some((c) => c.userId === u.id);
                return (
                  <tr key={u.id} className="border-b border-border/50">
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded bg-info-subtle text-info-foreground">
                          <Bot className="h-3 w-3" />
                        </span>
                        <div>
                          <div className="text-xs font-medium">{u.name}</div>
                          <div className="font-mono text-2xs text-muted-foreground">
                            {u.id}
                          </div>
                        </div>
                      </div>
                    </td>
                    {DUTIES.map((d) => {
                      const granted = u.duties.includes(d);
                      const conflict = granted && hasConflict(u.id, d);
                      return (
                        <td key={d} className="px-2 py-2 text-center">
                          {granted ? (
                            <span
                              className={cn(
                                "inline-flex h-5 w-5 items-center justify-center rounded",
                                conflict
                                  ? "bg-danger-subtle text-danger-foreground ring-1 ring-danger/40"
                                  : "bg-ok-subtle text-ok-foreground"
                              )}
                            >
                              <Check className="h-3 w-3" />
                            </span>
                          ) : (
                            <span className="text-border">·</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="px-3 py-2 text-center">
                      {conflicted ? (
                        <AlertTriangle className="mx-auto h-3.5 w-3.5 text-warn" />
                      ) : (
                        <Check className="mx-auto h-3.5 w-3.5 text-ok-foreground" />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex items-center gap-3 border-t border-border/70 px-3 py-2 text-2xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-ok-subtle ring-1 ring-ok/30" />
            Granted
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-danger-subtle ring-1 ring-danger/40" />
            Conflicting duty
          </span>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Conflicts */}
        <Card>
          <CardHeader className="border-b border-border/70 py-2.5">
            <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <AlertTriangle className="h-4 w-4 text-warn" />
              Conflict Flags
            </CardTitle>
          </CardHeader>
          <div className="divide-y divide-border/60">
            {SOD_CONFLICTS.map((c, i) => (
              <div key={i} className="p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    {c.userName}
                    <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-2xs">
                      {c.duties[0]} + {c.duties[1]}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <SeverityBadge severity={c.severity as TaskSeverity} />
                    {c.mitigated && <Badge variant="ok">Mitigated</Badge>}
                  </div>
                </div>
                <p className="mt-1 text-2xs text-muted-foreground">
                  <span className="font-medium text-foreground">Control:</span>{" "}
                  {c.mitigation}
                </p>
              </div>
            ))}
          </div>
        </Card>

        {/* Access review */}
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
            <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <CalendarClock className="h-4 w-4" />
              Quarterly Access Review
            </CardTitle>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                toast("Access review certified", {
                  description:
                    "Q2 FY26 privileged-access review certified by Internal Audit.",
                  tone: "ok",
                })
              }
            >
              Certify review
            </Button>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Reviewer</TableHead>
                <TableHead>Last reviewed</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {SOD_USERS.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-mono text-2xs font-medium">
                    {u.id}
                  </TableCell>
                  <TableCell className="text-2xs">
                    {personName(u.reviewerId)}
                  </TableCell>
                  <TableCell className="text-2xs tabular-nums text-muted-foreground">
                    {u.lastReviewed}
                  </TableCell>
                  <TableCell>
                    <StatusChip status={u.reviewStatus} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>
    </div>
  );
}
