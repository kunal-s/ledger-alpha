import {
  PageHeader,
  KpiTile,
  StatusChip,
} from "@/components/vocab";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  FILINGS,
  FILING_STATS,
  TAG_DRIFT,
  DRIFT_STATS,
  type DriftType,
} from "@/data/filings";
import { personName } from "@/data/people";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  Tags,
  Bot,
  CalendarClock,
  GitCompare,
  ArrowRight,
  AlertTriangle,
} from "lucide-react";

const DRIFT_STYLE: Record<DriftType, { variant: "ok" | "warn" | "danger" | "info" | "default"; label: string }> = {
  new: { variant: "info", label: "New" },
  changed: { variant: "warn", label: "Changed" },
  removed: { variant: "danger", label: "Removed" },
  unchanged: { variant: "default", label: "Unchanged" },
};

export function Filings() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Filings & Tagging"
        description="Regulatory filing tracker across jurisdictions and taxonomies, with a tag-drift check against the prior period. DX-01 Tagwright prepares the tagging; humans own sign-off."
        icon={<Tags className="h-5 w-5" />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="Filings"
          value={`${FILING_STATS.total}`}
          sublabel={`${FILING_STATS.filed} filed`}
          accent="info"
        />
        <KpiTile
          label="In Progress"
          value={`${FILING_STATS.inProgress}`}
          accent="warn"
          icon={<CalendarClock className="h-4 w-4" />}
        />
        <KpiTile
          label="Overdue"
          value={`${FILING_STATS.overdue}`}
          sublabel="needs attention"
          accent="danger"
          icon={<AlertTriangle className="h-4 w-4" />}
        />
        <KpiTile
          label="Tag Drift vs P05"
          value={`${DRIFT_STATS.total}`}
          sublabel={`${DRIFT_STATS.new} new · ${DRIFT_STATS.changed} changed`}
          accent="warn"
          icon={<GitCompare className="h-4 w-4" />}
        />
      </div>

      {/* Filing tracker */}
      <Card>
        <CardHeader className="border-b border-border/70 py-2.5">
          <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Filing Tracker
          </CardTitle>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Jurisdiction</TableHead>
              <TableHead>Entity</TableHead>
              <TableHead>Taxonomy</TableHead>
              <TableHead>Deadline</TableHead>
              <TableHead className="text-right">Tags</TableHead>
              <TableHead>Prepared by</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {FILINGS.map((f) => (
              <TableRow key={f.id}>
                <TableCell>
                  <div className="text-xs font-medium">{f.jurisdiction}</div>
                  <div className="text-2xs text-muted-foreground">
                    {f.regulator}
                  </div>
                </TableCell>
                <TableCell className="max-w-[180px] truncate text-xs">
                  {f.entity}
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{f.taxonomy}</Badge>
                </TableCell>
                <TableCell
                  className={cn(
                    "text-xs tabular-nums",
                    f.status === "overdue" && "font-medium text-danger-foreground"
                  )}
                >
                  {f.deadline}
                </TableCell>
                <TableCell className="text-right tnum text-xs">
                  {f.tagsApplied ? f.tagsApplied.toLocaleString() : "—"}
                </TableCell>
                <TableCell>
                  {f.agentId ? (
                    <span className="inline-flex items-center gap-1.5 text-2xs">
                      <span className="flex h-5 w-5 items-center justify-center rounded bg-info-subtle text-info-foreground">
                        <Bot className="h-3 w-3" />
                      </span>
                      DX-01 · {personName(f.ownerId).split(" ")[0]}
                    </span>
                  ) : (
                    <span className="text-2xs">{personName(f.ownerId)}</span>
                  )}
                </TableCell>
                <TableCell>
                  <StatusChip status={f.status} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Tag-drift check */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
          <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <GitCompare className="h-4 w-4" />
            Tag-Drift Check · vs P05 (IFRS 2025 taxonomy)
          </CardTitle>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              toast("Drift reconciled", {
                description:
                  "Re-tagged changed concepts and mapped new IFRS 18 / Pillar Two / ESRS elements.",
                tone: "ok",
              })
            }
          >
            Reconcile drift
          </Button>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Concept</TableHead>
              <TableHead>Prior tag</TableHead>
              <TableHead></TableHead>
              <TableHead>Current tag</TableHead>
              <TableHead>Change</TableHead>
              <TableHead className="text-right">Count</TableHead>
              <TableHead>Note</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {TAG_DRIFT.map((d) => (
              <TableRow
                key={d.concept}
                className={cn(d.type === "unchanged" && "opacity-60")}
              >
                <TableCell className="text-xs font-medium">{d.concept}</TableCell>
                <TableCell className="font-mono text-2xs text-muted-foreground">
                  {d.priorTag}
                </TableCell>
                <TableCell>
                  <ArrowRight className="h-3 w-3 text-muted-foreground" />
                </TableCell>
                <TableCell className="font-mono text-2xs">{d.currentTag}</TableCell>
                <TableCell>
                  <Badge variant={DRIFT_STYLE[d.type].variant}>
                    {DRIFT_STYLE[d.type].label}
                  </Badge>
                </TableCell>
                <TableCell className="text-right tnum text-xs">
                  {d.count || "—"}
                </TableCell>
                <TableCell className="max-w-[220px] truncate text-2xs text-muted-foreground">
                  {d.note}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
