import { useNavigate } from "react-router-dom";
import {
  PageHeader,
  KpiTile,
  SeverityBadge,
  StatusChip,
  ActivityRow,
  TraceToSource,
} from "@/components/vocab";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { GoldenSourceMap } from "@/components/data/GoldenSourceMap";
import { fmtInt } from "@/lib/format";
import {
  HARMONIZATION_STATS,
  DRIFT_ITEMS,
  ERP_COUNTS,
} from "@/data/dataLayer";
import { personName } from "@/data/people";
import { toast } from "@/lib/toast";
import {
  Database,
  GitBranch,
  ShieldAlert,
  Layers3,
  Bot,
  BookMarked,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  Boxes,
  AlertOctagon,
} from "lucide-react";
import type { ReactNode } from "react";

function SectionTitle({
  icon,
  children,
  action,
}: {
  icon: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
      <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <span className="text-foreground">{icon}</span>
        {children}
      </CardTitle>
      {action}
    </CardHeader>
  );
}

export function UnifiedDataLayer() {
  const navigate = useNavigate();
  const s = HARMONIZATION_STATS;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Unified Data Layer"
        description="One golden source. Every entity posts up from 9 SAP S/4HANA, 2 Oracle Fusion and 1 D365 instance into a single canonical model — agents only ever act on harmonized truth."
        icon={<Database className="h-5 w-5" />}
        badge={
          <Badge variant="ok" className="gap-1">
            <CheckCircle2 className="h-3 w-3" />
            {s.harmonizedPct.toFixed(1)}% harmonized
          </Badge>
        }
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => navigate("/lineage")}
            >
              <GitBranch className="h-4 w-4" />
              View lineage
            </Button>
            <Button
              onClick={() =>
                toast("Harmonization run queued", {
                  description:
                    "Re-reconciling source instances against the canonical model.",
                  tone: "info",
                })
              }
            >
              <RefreshCw className="h-4 w-4" />
              Run harmonization
            </Button>
          </>
        }
      />

      {/* Harmonization stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="Instances Unified"
          value={fmtInt(s.instancesUnified)}
          sublabel={`${ERP_COUNTS.sap} SAP · ${ERP_COUNTS.oracle} Oracle · ${ERP_COUNTS.d365} D365`}
          accent="info"
          icon={<Boxes className="h-4 w-4" />}
        />
        <KpiTile
          label="Accounts Mapped"
          value={fmtInt(s.accountsMapped)}
          sublabel={`to ${fmtInt(s.canonicalAccounts)} canonical`}
          accent="info"
          icon={<Layers3 className="h-4 w-4" />}
        />
        <KpiTile
          label="Harmonized"
          value={`${s.harmonizedPct.toFixed(1)}%`}
          delta="+1.2pp vs P05"
          trend="up"
          goodWhen="up"
          accent="ok"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <KpiTile
          label="Open Drift Items"
          value={fmtInt(s.openDrift)}
          sublabel="awaiting stewardship"
          accent="warn"
          icon={<ShieldAlert className="h-4 w-4" />}
          onClick={() =>
            document
              .getElementById("drift")
              ?.scrollIntoView({ behavior: "smooth" })
          }
        />
      </div>

      {/* Centerpiece — golden source semantic map */}
      <Card>
        <SectionTitle
          icon={<Database className="h-4 w-4 text-primary" />}
          action={
            <div className="flex items-center gap-4 text-2xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-primary" />
                Golden source
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-warn" />
                Drift detected
              </span>
            </div>
          }
        >
          Golden Source Topology
        </SectionTitle>
        <div className="p-4">
          <GoldenSourceMap />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 px-4 py-2.5 text-2xs text-muted-foreground">
          <span>
            Last full harmonization{" "}
            <span className="font-medium text-foreground">{s.lastSync}</span> ·{" "}
            {fmtInt(s.recordsHarmonizedToday)} records reconciled today
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-ok" />
            Streaming from {s.instancesUnified} source instances
          </span>
        </div>
      </Card>

      {/* Drift detection + what consumes this */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Drift detection list */}
        <Card id="drift" className="lg:col-span-2">
          <SectionTitle
            icon={<ShieldAlert className="h-4 w-4 text-warn" />}
            action={
              <span className="text-2xs text-muted-foreground">
                {s.openDrift} open · governed by MDG stewardship
              </span>
            }
          >
            Drift Detection
          </SectionTitle>
          <div className="px-1.5 py-1">
            {DRIFT_ITEMS.map((d) => (
              <ActivityRow
                key={d.id}
                icon={<AlertOctagon className="h-3.5 w-3.5 text-warn" />}
                title={
                  <span className="flex items-center gap-2">
                    <span className="font-medium">{d.kind}</span>
                    <span className="font-mono text-2xs text-muted-foreground">
                      {d.field}
                    </span>
                  </span>
                }
                meta={
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span>
                      {d.instances[0]} ↔ {d.instances[1]}
                    </span>
                    <span className="text-border">·</span>
                    <span>
                      steward{" "}
                      <span className="font-medium text-foreground">
                        {personName(d.stewardId)}
                      </span>
                    </span>
                    <span className="text-border">·</span>
                    <span>aged {d.ageDays}d</span>
                    <TraceToSource sourceRef={d.sourceRef} />
                  </span>
                }
                right={
                  <div className="flex items-center gap-2">
                    <SeverityBadge severity={d.severity} />
                    <StatusChip status={d.status} />
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 px-2 text-2xs"
                      onClick={() =>
                        toast("Routed to steward", {
                          description: `${d.kind} (${d.field}) assigned to ${personName(d.stewardId)} for resolution.`,
                          tone: "info",
                        })
                      }
                    >
                      Resolve
                    </Button>
                  </div>
                }
              />
            ))}
          </div>
        </Card>

        {/* What consumes this */}
        <Card>
          <SectionTitle icon={<Bot className="h-4 w-4 text-info" />}>
            What Consumes This
          </SectionTitle>
          <div className="space-y-3 p-3">
            <p className="text-xs text-muted-foreground">
              Downstream consumers read exclusively from the harmonized golden
              source — never from raw source instances.
            </p>

            <button
              onClick={() => navigate("/agents")}
              className="group flex w-full items-center gap-3 rounded-lg border border-border bg-card p-3 text-left transition-colors hover:border-primary/40 hover:bg-accent/40"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-info-subtle text-info-foreground">
                <Bot className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">Agent Fleet</div>
                <div className="text-2xs text-muted-foreground">
                  9 agents act only on harmonized truth
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </button>

            <button
              onClick={() => navigate("/knowledge")}
              className="group flex w-full items-center gap-3 rounded-lg border border-border bg-card p-3 text-left transition-colors hover:border-primary/40 hover:bg-accent/40"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-secondary text-foreground">
                <BookMarked className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">Knowledge Layer</div>
                <div className="text-2xs text-muted-foreground">
                  Policies & account mappings the agents reason over
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </button>

            <button
              onClick={() => navigate("/lineage")}
              className="group flex w-full items-center gap-3 rounded-lg border border-border bg-card p-3 text-left transition-colors hover:border-primary/40 hover:bg-accent/40"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-secondary text-foreground">
                <GitBranch className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">Lineage</div>
                <div className="text-2xs text-muted-foreground">
                  Trace any figure back to its source transaction
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
