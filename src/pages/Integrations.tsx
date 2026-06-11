import { useNavigate } from "react-router-dom";
import { PageHeader, KpiTile, StatusChip } from "@/components/vocab";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  CONNECTORS,
  INTEGRATION_STATS,
  type ConnectorHealth,
} from "@/data/integrations";
import { fmtInt } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  Plug,
  Terminal,
  ArrowRight,
  Wrench,
  Activity,
  Boxes,
} from "lucide-react";

const HEALTH_DOT: Record<ConnectorHealth, string> = {
  healthy: "bg-ok",
  degraded: "bg-warn",
  down: "bg-danger",
};

export function Integrations() {
  const navigate = useNavigate();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Integrations"
        description="Source and downstream systems connected to the platform — exposed to the agent fleet as a governed MCP tool surface."
        icon={<Plug className="h-5 w-5" />}
      />

      {/* MCP tool surface note */}
      <Card className="border-info/30 bg-info-subtle/40">
        <div className="flex items-start gap-3 p-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-info/10 text-info-foreground">
            <Terminal className="h-4 w-4" />
          </div>
          <div className="text-xs">
            <div className="text-sm font-semibold">MCP tool surface</div>
            <p className="mt-0.5 text-muted-foreground">
              Every connector is exposed to agents as typed Model Context Protocol
              tools — agents call <span className="font-mono">query_trial_balance</span>
              , <span className="font-mono">post_journal</span> or{" "}
              <span className="font-mono">apply_tag</span> rather than bespoke
              integrations. {INTEGRATION_STATS.tools} tools across{" "}
              {INTEGRATION_STATS.total} connectors,{" "}
              {INTEGRATION_STATS.writeTools} write-scoped and gated by the Control
              Plane.
            </p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="Connectors"
          value={`${INTEGRATION_STATS.total}`}
          accent="info"
          icon={<Boxes className="h-4 w-4" />}
        />
        <KpiTile
          label="Healthy"
          value={`${INTEGRATION_STATS.healthy}`}
          sublabel={`${INTEGRATION_STATS.degraded} degraded`}
          accent="ok"
          icon={<Activity className="h-4 w-4" />}
        />
        <KpiTile
          label="MCP Tools"
          value={`${INTEGRATION_STATS.tools}`}
          accent="info"
          icon={<Wrench className="h-4 w-4" />}
        />
        <KpiTile
          label="Write-scoped"
          value={`${INTEGRATION_STATS.writeTools}`}
          sublabel="Control-Plane gated"
          accent="warn"
        />
      </div>

      {/* Connector grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {CONNECTORS.map((c) => (
          <Card
            key={c.id}
            onClick={() => navigate(`/integrations/${c.id}`)}
            className="group cursor-pointer p-4 transition-shadow hover:shadow-md"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-foreground">
                  <Plug className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold">{c.name}</div>
                  <div className="text-2xs text-muted-foreground">
                    {c.vendor} · {c.category}
                  </div>
                </div>
              </div>
              <span className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    HEALTH_DOT[c.health],
                    c.health === "healthy" && "animate-pulse-soft"
                  )}
                />
                <StatusChip status={c.health} dot={false} />
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border/70 pt-3">
              <div>
                <div className="text-2xs uppercase tracking-wide text-muted-foreground">
                  Instances
                </div>
                <div className="text-sm font-semibold tnum">{c.instances}</div>
              </div>
              <div>
                <div className="text-2xs uppercase tracking-wide text-muted-foreground">
                  Tools
                </div>
                <div className="text-sm font-semibold tnum">{c.tools.length}</div>
              </div>
              <div>
                <div className="text-2xs uppercase tracking-wide text-muted-foreground">
                  Today
                </div>
                <div className="text-sm font-semibold tnum">
                  {fmtInt(c.recordsToday)}
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <Badge variant="outline">{c.direction}</Badge>
              <span className="flex items-center gap-1 text-2xs font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                View connector
                <ArrowRight className="h-3 w-3" />
              </span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
