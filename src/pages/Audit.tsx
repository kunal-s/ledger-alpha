import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader, KpiTile, StatusChip, TraceToSource } from "@/components/vocab";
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
  PBC_ITEMS,
  PBC_STATS,
  EVIDENCE_ROOM,
  AUDIT_STATS,
  EXTERNAL_AUDITOR,
} from "@/data/audit";
import { personName } from "@/data/people";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  FileSearch,
  Eye,
  Lock,
  FileArchive,
  RotateCcw,
  ShieldCheck,
  Inbox,
} from "lucide-react";

export function Audit() {
  const navigate = useNavigate();
  const [extView, setExtView] = useState(false);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Audit & Evidence"
        description="The auditor's workspace — PBC request tracking, an immutable evidence room, and one-click decision reproduction. Every agent action is provable."
        icon={<FileSearch className="h-5 w-5" />}
        actions={
          <button
            onClick={() => setExtView((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors",
              extView
                ? "border-info/30 bg-info-subtle text-info-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            <Eye className="h-3.5 w-3.5" />
            {extView ? "External auditor view" : "Internal view"}
          </button>
        }
      />

      {/* External auditor banner */}
      {extView && (
        <Card className="border-info/30 bg-info-subtle/40">
          <div className="flex items-center gap-3 p-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-info/10 text-info-foreground">
              <Lock className="h-4 w-4" />
            </div>
            <div className="flex-1 text-xs">
              <span className="font-semibold">
                Read-only — {EXTERNAL_AUDITOR.name}, {EXTERNAL_AUDITOR.org}
              </span>
              <span className="text-muted-foreground">
                {" "}sees provided evidence and can reproduce decisions, but cannot
                edit records or post.
              </span>
            </div>
            <Badge variant="info">External Auditor</Badge>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="PBC Items"
          value={`${PBC_STATS.total}`}
          sublabel={`${PBC_STATS.outstanding} outstanding`}
          accent="info"
          icon={<Inbox className="h-4 w-4" />}
        />
        <KpiTile
          label="Accepted"
          value={`${PBC_STATS.accepted}`}
          accent="ok"
          icon={<ShieldCheck className="h-4 w-4" />}
        />
        <KpiTile
          label="Evidence Records"
          value={`${AUDIT_STATS.evidence}`}
          sublabel="immutable"
          accent="info"
          icon={<FileArchive className="h-4 w-4" />}
        />
        <KpiTile
          label="Reproducible"
          value={`${AUDIT_STATS.reproducible}`}
          sublabel="without model weights"
          accent="ok"
        />
      </div>

      {/* PBC list */}
      <Card>
        <CardHeader className="border-b border-border/70 py-2.5">
          <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            PBC Request List · {EXTERNAL_AUDITOR.org}
          </CardTitle>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Request</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Due</TableHead>
              <TableHead className="text-right">Evidence</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {PBC_ITEMS.map((p) => (
              <TableRow key={p.id}>
                <TableCell>
                  <div className="text-xs font-medium">{p.title}</div>
                  <div className="font-mono text-2xs text-muted-foreground">
                    {p.id}
                  </div>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {p.category}
                </TableCell>
                <TableCell className="text-2xs">{personName(p.ownerId)}</TableCell>
                <TableCell className="text-2xs tabular-nums text-muted-foreground">
                  {p.dueLabel}
                </TableCell>
                <TableCell className="text-right tnum text-xs">
                  {p.evidenceCount || "—"}
                </TableCell>
                <TableCell>
                  <StatusChip status={p.status} />
                </TableCell>
                <TableCell>
                  {!extView &&
                    (p.status === "requested" || p.status === "in-progress") && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-2xs"
                        onClick={() =>
                          toast("Evidence provided", {
                            description: `${p.id} marked provided to ${EXTERNAL_AUDITOR.name}.`,
                            tone: "ok",
                          })
                        }
                      >
                        Provide
                      </Button>
                    )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Evidence room */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
          <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <FileArchive className="h-4 w-4" />
            Evidence Room
          </CardTitle>
          <span className="text-2xs text-muted-foreground">
            Immutable · hash-chained
          </span>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Evidence</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Linked record</TableHead>
              <TableHead>Hash</TableHead>
              <TableHead>Captured</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {EVIDENCE_ROOM.map((e) => (
              <TableRow key={e.id}>
                <TableCell>
                  <div className="text-xs font-medium">{e.title}</div>
                  <div className="font-mono text-2xs text-muted-foreground">
                    {e.id}
                  </div>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {e.type}
                </TableCell>
                <TableCell className="font-mono text-2xs">{e.linkedRef}</TableCell>
                <TableCell className="font-mono text-2xs text-muted-foreground">
                  {e.hash}
                </TableCell>
                <TableCell className="text-2xs tabular-nums text-muted-foreground">
                  {e.dateLabel}
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1">
                    <TraceToSource sourceRef={e.id} label="View" />
                    {e.reproducible && e.actionId && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 gap-1 px-2 text-2xs"
                        onClick={() => navigate(`/control/action/${e.actionId}`)}
                      >
                        <RotateCcw className="h-3 w-3" />
                        Reproduce
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
