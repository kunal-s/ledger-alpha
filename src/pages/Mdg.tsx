import { useState } from "react";
import {
  PageHeader,
  KpiTile,
  SeverityBadge,
  StatusChip,
  TraceToSource,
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
  COA_MASTER,
  COST_CENTRES,
  ENTITY_MASTER,
  HARMONIZATION_REQUESTS,
  MDG_STATS,
} from "@/data/mdg";
import { ERP_COUNTS } from "@/data/dataLayer";
import { personName } from "@/data/people";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { TaskSeverity } from "@/types";
import {
  ShieldCheck,
  AlertTriangle,
  ListTree,
  Building2,
  FileSpreadsheet,
  Check,
} from "lucide-react";

type Tab = "coa" | "cc" | "entity";
const TABS: { id: Tab; label: string; icon: typeof ListTree }[] = [
  { id: "coa", label: "Chart of Accounts", icon: FileSpreadsheet },
  { id: "cc", label: "Cost Centres", icon: ListTree },
  { id: "entity", label: "Entity Master", icon: Building2 },
];

function DriftCell({ drift }: { drift: boolean }) {
  return drift ? (
    <span className="inline-flex items-center gap-1 text-2xs font-medium text-warn-foreground">
      <AlertTriangle className="h-3 w-3" />
      Drift
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-2xs text-ok-foreground">
      <Check className="h-3 w-3" />
      Aligned
    </span>
  );
}

export function Mdg() {
  const [tab, setTab] = useState<Tab>("coa");

  return (
    <div className="space-y-5">
      <PageHeader
        title="Master Data Governance"
        description="Chart of accounts, cost-centre hierarchy and entity master — governed across all source instances with drift detection and steward-owned harmonization."
        icon={<ShieldCheck className="h-5 w-5" />}
        badge={
          <Badge variant="ok" className="gap-1">
            <ShieldCheck className="h-3 w-3" />
            Steward: Olivia Chen
          </Badge>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="Canonical Accounts"
          value={`${MDG_STATS.accounts}`}
          sublabel={`across ${ERP_COUNTS.total} instances`}
          accent="info"
        />
        <KpiTile
          label="Cost Centres"
          value={`${MDG_STATS.costCentres}`}
          sublabel={`${MDG_STATS.ccDrift} drifting`}
          accent="info"
        />
        <KpiTile
          label="Entities Mastered"
          value={`${MDG_STATS.entities}`}
          accent="info"
        />
        <KpiTile
          label="Pending Requests"
          value={`${MDG_STATS.pendingRequests}`}
          sublabel="awaiting steward"
          accent="warn"
          icon={<AlertTriangle className="h-4 w-4" />}
        />
      </div>

      {/* Master data tabs */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2">
          <div className="flex items-center gap-1">
            {TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
                    tab === t.id
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </CardHeader>

        {tab === "coa" && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Account</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Canonical</TableHead>
                <TableHead className="text-right">Instances mapped</TableHead>
                <TableHead>Governance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {COA_MASTER.map((c) => (
                <TableRow key={c.code} className={cn(c.drift && "bg-warn-subtle/20")}>
                  <TableCell>
                    <span className="font-mono text-2xs font-medium">{c.code}</span>{" "}
                    <span className="text-xs">{c.name}</span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {c.type}
                  </TableCell>
                  <TableCell className="font-mono text-2xs">{c.canonical}</TableCell>
                  <TableCell className="text-right tnum text-xs">
                    {c.instancesMapped}/{ERP_COUNTS.total}
                  </TableCell>
                  <TableCell>
                    <DriftCell drift={c.drift} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {tab === "cc" && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cost centre</TableHead>
                <TableHead>Parent</TableHead>
                <TableHead>Owner segment</TableHead>
                <TableHead>Governance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {COST_CENTRES.map((c) => (
                <TableRow key={c.code} className={cn(c.drift && "bg-warn-subtle/20")}>
                  <TableCell>
                    <span className="font-mono text-2xs font-medium">{c.code}</span>{" "}
                    <span className="text-xs">{c.name}</span>
                  </TableCell>
                  <TableCell className="font-mono text-2xs text-muted-foreground">
                    {c.parent}
                  </TableCell>
                  <TableCell className="text-xs">{c.ownerSegment}</TableCell>
                  <TableCell>
                    <DriftCell drift={c.drift} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {tab === "entity" && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Entity</TableHead>
                <TableHead>Segment</TableHead>
                <TableHead>Functional</TableHead>
                <TableHead>GAAP</TableHead>
                <TableHead>ERP instance</TableHead>
                <TableHead>Governance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ENTITY_MASTER.map((e) => (
                <TableRow key={e.id} className={cn(e.drift && "bg-warn-subtle/20")}>
                  <TableCell className="font-mono text-2xs font-medium">
                    {e.id}
                  </TableCell>
                  <TableCell className="text-xs">{e.segment}</TableCell>
                  <TableCell className="text-xs">{e.functionalCcy}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {e.gaap}
                  </TableCell>
                  <TableCell className="font-mono text-2xs text-muted-foreground">
                    {e.erp}
                  </TableCell>
                  <TableCell>
                    <DriftCell drift={e.drift} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* Pending harmonization requests */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
          <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Pending Harmonization Requests
          </CardTitle>
          <span className="text-2xs text-muted-foreground">
            {MDG_STATS.pendingRequests} open
          </span>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Request</TableHead>
              <TableHead>Field</TableHead>
              <TableHead>Instances</TableHead>
              <TableHead>Steward</TableHead>
              <TableHead className="text-right">Age</TableHead>
              <TableHead>Severity</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {HARMONIZATION_REQUESTS.map((r) => (
              <TableRow key={r.id}>
                <TableCell>
                  <div className="text-xs font-medium">{r.kind}</div>
                  <div className="font-mono text-2xs text-muted-foreground">
                    {r.id}
                  </div>
                </TableCell>
                <TableCell className="font-mono text-2xs">{r.field}</TableCell>
                <TableCell className="font-mono text-2xs text-muted-foreground">
                  {r.instances[0]} ↔ {r.instances[1]}
                </TableCell>
                <TableCell className="text-2xs">{personName(r.stewardId)}</TableCell>
                <TableCell className="text-right tnum text-xs">
                  {r.ageDays}d
                </TableCell>
                <TableCell>
                  <SeverityBadge severity={r.severity as TaskSeverity} />
                </TableCell>
                <TableCell>
                  <StatusChip status={r.status} />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <TraceToSource sourceRef={r.sourceRef} />
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 px-2 text-2xs"
                      onClick={() =>
                        toast("Harmonized", {
                          description: `${r.kind} (${r.field}) aligned to the canonical master by ${personName(r.stewardId)}.`,
                          tone: "ok",
                        })
                      }
                    >
                      Harmonize
                    </Button>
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
