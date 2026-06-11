import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  PageHeader,
  KpiTile,
  StatusChip,
  ConfidenceChip,
  TraceToSource,
} from "@/components/vocab";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useCurrencyStore } from "@/lib/stores";
import { fmtMoney, fmtPct } from "@/lib/format";
import {
  getGroupConsolidation,
  translationStatus,
  getGaapBridge,
  KEYSTONE_PREP,
  type GaapBasis,
} from "@/data/consolidation";
import { ENTITIES } from "@/data/entities";
import { agentName } from "@/data/agents";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import {
  Layers,
  Bot,
  ChevronRight,
  ChevronDown,
  Building2,
  ArrowRight,
  Scissors,
  Coins,
  RefreshCw,
} from "lucide-react";

const GAAP_BASES: GaapBasis[] = ["IFRS", "US GAAP", "Local"];
const GAAP_DEMO_ENTITY = "CG-CMT-DE-02";

function SectionTitle({
  icon,
  children,
  action,
}: {
  icon?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
      <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {icon && <span className="text-foreground">{icon}</span>}
        {children}
      </CardTitle>
      {action}
    </CardHeader>
  );
}

export function Consolidation() {
  const navigate = useNavigate();
  const { ccy } = useCurrencyStore();
  const group = useMemo(() => getGroupConsolidation(ccy), [ccy]);

  const [expanded, setExpanded] = useState<Set<string>>(new Set(["CMT"]));
  const [gaap, setGaap] = useState<GaapBasis>("IFRS");

  const bridge = useMemo(() => getGaapBridge(GAAP_DEMO_ENTITY), []);
  const elim = group.eliminations;

  const toggle = (code: string) =>
    setExpanded((s) => {
      const n = new Set(s);
      n.has(code) ? n.delete(code) : n.add(code);
      return n;
    });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Consolidation"
        description="Group consolidation across 6 segments and 214 entities under IAS 21. Switch the group currency (top bar) — every presentation figure re-translates live; entity functional figures stay fixed."
        icon={<Layers className="h-5 w-5" />}
        badge={
          <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 text-2xs font-semibold text-primary">
            <Coins className="h-3 w-3" />
            Presenting in {ccy}
          </span>
        }
      />

      {/* CN-01 Keystone preparing */}
      <Card className="border-info/30 bg-info-subtle/40">
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-info/10 text-info-foreground">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold">
                {agentName(KEYSTONE_PREP.agentId)} is preparing the consolidation
                <ConfidenceChip score={KEYSTONE_PREP.confidence} />
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {KEYSTONE_PREP.staged} of {KEYSTONE_PREP.total} entities staged ·{" "}
                {KEYSTONE_PREP.eliminationsPosted.toLocaleString()} eliminations
                posted · CTA computed
                <TraceToSource sourceRef="CN-01·CONSOL-RUN-P06" className="ml-2" />
              </div>
            </div>
          </div>
          <div className="w-full sm:w-56">
            <div className="flex items-center justify-between text-2xs text-muted-foreground">
              <span>Staging progress</span>
              <span className="font-semibold text-foreground tnum">
                {fmtPct(KEYSTONE_PREP.progress)}
              </span>
            </div>
            <Progress
              value={KEYSTONE_PREP.progress * 100}
              className="mt-1"
              indicatorClassName="bg-info"
            />
          </div>
        </div>
      </Card>

      {/* Group KPIs — re-present live */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="Consolidated Assets"
          value={fmtMoney(group.assets, ccy)}
          sublabel="@ closing rate"
          accent="info"
        />
        <KpiTile
          label="Group Revenue"
          value={fmtMoney(group.revenue, ccy)}
          sublabel="@ average rate"
          accent="info"
        />
        <KpiTile
          label="Net Income"
          value={fmtMoney(group.netIncome, ccy)}
          sublabel="@ average rate"
          accent="ok"
        />
        <KpiTile
          label="CTA → OCI"
          value={fmtMoney(group.cta, ccy)}
          sublabel="IAS 21 translation"
          accent="warn"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Consolidation tree */}
        <Card className="lg:col-span-2">
          <SectionTitle
            icon={<Building2 className="h-4 w-4" />}
            action={
              <span className="text-2xs text-muted-foreground">
                6 segments · {ENTITIES.length} entities
              </span>
            }
          >
            Group Consolidation Tree
          </SectionTitle>
          <div className="divide-y divide-border/60">
            {group.segments.map((seg) => {
              const open = expanded.has(seg.code);
              const segEntities = ENTITIES.filter((e) => e.segment === seg.code);
              return (
                <div key={seg.code}>
                  <button
                    onClick={() => toggle(seg.code)}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-accent/40"
                  >
                    {open ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        {seg.name}
                        <span className="text-2xs font-normal text-muted-foreground">
                          {seg.entityCount} entities · {seg.translated} translated
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <Progress
                          value={seg.closeProgress * 100}
                          className="h-1 w-32"
                        />
                        <span className="text-2xs text-muted-foreground tnum">
                          {fmtPct(seg.closeProgress)} closed
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold tnum">
                        {fmtMoney(seg.assets, ccy)}
                      </div>
                      <div className="text-2xs text-muted-foreground tnum">
                        CTA {fmtMoney(seg.cta, ccy)}
                      </div>
                    </div>
                  </button>

                  {open && (
                    <div className="bg-muted/20 pb-1">
                      {segEntities.slice(0, 8).map((e) => (
                        <button
                          key={e.id}
                          onClick={() =>
                            navigate(`/consolidation/entity/${e.id}`)
                          }
                          className="group flex w-full items-center gap-3 px-3 py-1.5 pl-10 text-left transition-colors hover:bg-accent/50"
                        >
                          <span className="font-mono text-2xs">{e.id}</span>
                          <span className="rounded bg-secondary px-1 py-0.5 text-2xs font-medium text-muted-foreground">
                            {e.functionalCcy}
                          </span>
                          <span className="flex-1 truncate text-2xs text-muted-foreground">
                            {e.name}
                          </span>
                          <StatusChip status={e.closeStatus} />
                          <StatusChip status={translationStatus(e.closeStatus)} />
                          <ArrowRight className="h-3 w-3 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                        </button>
                      ))}
                      {segEntities.length > 8 && (
                        <div className="px-3 py-1.5 pl-10 text-2xs text-muted-foreground">
                          +{segEntities.length - 8} more entities
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        {/* Right column — IAS 21 translation + eliminations */}
        <div className="space-y-4">
          {/* IAS 21 translation panel */}
          <Card>
            <SectionTitle
              icon={<RefreshCw className="h-4 w-4" />}
              action={
                <span className="rounded bg-primary/10 px-1.5 py-0.5 text-2xs font-semibold text-primary">
                  {ccy}
                </span>
              }
            >
              IAS 21 Translation
            </SectionTitle>
            <div className="divide-y divide-border/60 text-sm">
              <div className="flex items-center justify-between px-4 py-2.5">
                <div>
                  <div className="font-medium">Balance sheet</div>
                  <div className="text-2xs text-muted-foreground">
                    Assets & liabilities @ closing rate
                  </div>
                </div>
                <span className="tnum font-semibold">
                  {fmtMoney(group.assets, ccy)}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <div>
                  <div className="font-medium">Profit & loss</div>
                  <div className="text-2xs text-muted-foreground">
                    Income & expenses @ average rate
                  </div>
                </div>
                <span className="tnum font-semibold">
                  {fmtMoney(group.revenue, ccy)}
                </span>
              </div>
              <div className="flex items-center justify-between bg-warn-subtle/40 px-4 py-2.5">
                <div>
                  <div className="font-medium text-warn-foreground">
                    Cumulative translation adj.
                  </div>
                  <div className="text-2xs text-muted-foreground">
                    Exchange difference → OCI
                  </div>
                </div>
                <span className="tnum font-semibold text-warn-foreground">
                  {fmtMoney(group.cta, ccy)}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <div className="font-medium">Net equity</div>
                <span className="tnum font-semibold">
                  {fmtMoney(group.equity, ccy)}
                </span>
              </div>
            </div>
            <div className="border-t border-border/70 px-4 py-2 text-2xs text-muted-foreground">
              Switch USD / EUR / GBP in the top bar to re-translate.
            </div>
          </Card>

          {/* Eliminations summary */}
          <Card>
            <SectionTitle icon={<Scissors className="h-4 w-4" />}>
              Eliminations
            </SectionTitle>
            <div className="divide-y divide-border/60 text-sm">
              {[
                {
                  label: "IC revenue / expenses",
                  hint: `across ${elim.pairs} IC pairs`,
                  value: -elim.icRevenue,
                },
                {
                  label: "IC balances",
                  hint: "receivables / payables",
                  value: -elim.icBalances,
                },
                {
                  label: "Investment in subsidiaries",
                  hint: "against equity",
                  value: -elim.investment,
                },
                {
                  label: "Minority interest (NCI)",
                  hint: "non-controlling",
                  value: elim.minorityInterest,
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between px-4 py-2"
                >
                  <div>
                    <div className="font-medium">{row.label}</div>
                    <div className="text-2xs text-muted-foreground">
                      {row.hint}
                    </div>
                  </div>
                  <span
                    className={cn(
                      "tnum font-semibold",
                      row.value < 0 ? "text-danger-foreground" : "text-foreground"
                    )}
                  >
                    {fmtMoney(row.value, ccy)}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Multi-GAAP toggle */}
      <Card>
        <SectionTitle
          icon={<Layers className="h-4 w-4" />}
          action={
            <button
              onClick={() => navigate(`/consolidation/entity/${GAAP_DEMO_ENTITY}`)}
              className="flex items-center gap-1 text-2xs font-medium text-primary hover:underline"
            >
              Open entity
              <ArrowRight className="h-3 w-3" />
            </button>
          }
        >
          Multi-GAAP Re-presentation · {GAAP_DEMO_ENTITY}
        </SectionTitle>
        <div className="p-4">
          <div className="mb-4 flex items-center gap-2">
            <span className="text-2xs uppercase tracking-wide text-muted-foreground">
              Basis
            </span>
            <div className="flex items-center rounded-md border border-input bg-background p-0.5">
              {GAAP_BASES.map((b) => (
                <button
                  key={b}
                  onClick={() => setGaap(b)}
                  className={cn(
                    "rounded px-2.5 py-1 text-xs font-medium transition-colors",
                    gaap === b
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {b}
                </button>
              ))}
            </div>
            <span className="text-2xs text-muted-foreground">
              Same entity, re-presented under {gaap}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="space-y-2">
              <KpiTile
                label={`Net Income · ${gaap}`}
                value={fmtMoney(bridge.netIncome[gaap], ccy)}
                accent="ok"
              />
              <KpiTile
                label={`Equity · ${gaap}`}
                value={fmtMoney(bridge.equity[gaap], ccy)}
                accent="info"
              />
            </div>
            <div className="lg:col-span-2">
              <div className="overflow-hidden rounded-lg border border-border">
                <div className="grid grid-cols-[1fr_auto_auto] gap-x-4 bg-muted/40 px-3 py-1.5 text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <span>GAAP adjustment vs IFRS</span>
                  <span className="text-right">US GAAP</span>
                  <span className="text-right">Local</span>
                </div>
                {bridge.adjustments.map((a) => (
                  <div
                    key={a.label}
                    className="grid grid-cols-[1fr_auto_auto] gap-x-4 border-t border-border/60 px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-medium">{a.label}</div>
                      <div className="text-2xs text-muted-foreground">
                        {a.standard}
                      </div>
                    </div>
                    <span
                      className={cn(
                        "self-center text-right tnum",
                        a.usGaapUSD < 0
                          ? "text-danger-foreground"
                          : "text-ok-foreground"
                      )}
                    >
                      {fmtMoney(a.usGaapUSD, ccy)}
                    </span>
                    <span
                      className={cn(
                        "self-center text-right tnum",
                        a.localUSD < 0
                          ? "text-danger-foreground"
                          : a.localUSD > 0
                          ? "text-ok-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      {a.localUSD === 0 ? "—" : fmtMoney(a.localUSD, ccy)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
