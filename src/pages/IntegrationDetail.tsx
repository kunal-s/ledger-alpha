import { useParams, useNavigate } from "react-router-dom";
import { StatusChip } from "@/components/vocab";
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
import { connectorById, getSyncRuns } from "@/data/integrations";
import { fmtInt } from "@/lib/format";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  Plug,
  ArrowLeft,
  RefreshCw,
  Terminal,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from "lucide-react";
import type { ReactNode } from "react";

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <div className="text-2xs uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="mt-0.5 text-sm font-semibold tnum">{value}</div>
    </div>
  );
}

const RUN_ICON = {
  ok: { icon: CheckCircle2, cls: "text-ok-foreground" },
  warn: { icon: AlertTriangle, cls: "text-warn-foreground" },
  failed: { icon: XCircle, cls: "text-danger-foreground" },
};

export function IntegrationDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const connector = id ? connectorById[id] : undefined;

  if (!connector) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate("/integrations")}>
          <ArrowLeft className="h-4 w-4" />
          Integrations
        </Button>
        <Card className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <Plug className="h-8 w-8 text-muted-foreground" />
          <div className="text-sm font-medium">Connector not found</div>
        </Card>
      </div>
    );
  }

  const runs = getSyncRuns(connector.id);

  return (
    <div className="space-y-5">
      <button
        onClick={() => navigate("/integrations")}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Integrations
      </button>

      {/* Header */}
      <Card className="p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-foreground">
              <Plug className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-semibold tracking-tight">
                  {connector.name}
                </h1>
                <StatusChip status={connector.health} />
                <Badge variant="outline">
                  {connector.direction === "inbound" ? (
                    <ArrowDownToLine className="mr-1 h-3 w-3" />
                  ) : (
                    <ArrowUpFromLine className="mr-1 h-3 w-3" />
                  )}
                  {connector.direction}
                </Badge>
              </div>
              <div className="mt-1 text-sm text-muted-foreground">
                {connector.vendor} · {connector.category} · {connector.instances}{" "}
                instance{connector.instances > 1 ? "s" : ""}
              </div>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() =>
              toast("Sync triggered", {
                description: `Manual sync started for ${connector.name}.`,
                tone: "info",
              })
            }
          >
            <RefreshCw className="h-4 w-4" />
            Sync now
          </Button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-5 border-t border-border/70 pt-4 sm:grid-cols-4">
          <Stat label="Last sync" value={connector.lastSync} />
          <Stat label="Cadence" value={connector.cadence} />
          <Stat label="Records today" value={fmtInt(connector.recordsToday)} />
          <Stat label="MCP tools" value={connector.tools.length} />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Exposed tools */}
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
            <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <Terminal className="h-4 w-4" />
              Exposed MCP Tools
            </CardTitle>
            <span className="text-2xs text-muted-foreground">
              {connector.tools.filter((t) => t.kind === "write").length}{" "}
              write-scoped
            </span>
          </CardHeader>
          <div className="divide-y divide-border/60">
            {connector.tools.map((t) => (
              <div key={t.name} className="flex items-start gap-3 px-4 py-2.5">
                <span
                  className={cn(
                    "mt-0.5 inline-flex items-center rounded px-1.5 py-0.5 text-2xs font-semibold uppercase",
                    t.kind === "write"
                      ? "bg-warn-subtle text-warn-foreground"
                      : "bg-secondary text-muted-foreground"
                  )}
                >
                  {t.kind}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-xs font-medium">{t.name}</div>
                  <div className="text-2xs text-muted-foreground">{t.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Sync runs */}
        <Card>
          <CardHeader className="border-b border-border/70 py-2.5">
            <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Recent Sync Runs
            </CardTitle>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Run</TableHead>
                <TableHead className="text-right">Records</TableHead>
                <TableHead className="text-right">Duration</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {runs.map((r, i) => {
                const ri = RUN_ICON[r.status];
                const Icon = ri.icon;
                return (
                  <TableRow key={i}>
                    <TableCell className="text-2xs tabular-nums text-muted-foreground">
                      {r.label}
                    </TableCell>
                    <TableCell className="text-right tnum text-xs">
                      {fmtInt(r.records)}
                    </TableCell>
                    <TableCell className="text-right tnum text-2xs text-muted-foreground">
                      {(r.durationMs / 1000).toFixed(1)}s
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn("inline-flex items-center gap-1 text-2xs font-medium", ri.cls)}
                      >
                        <Icon className="h-3 w-3" />
                        {r.status === "ok" ? "OK" : r.status === "warn" ? "Lag" : "Failed"}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      </div>
    </div>
  );
}
