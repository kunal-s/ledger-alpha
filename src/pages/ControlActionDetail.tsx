import { useParams, useNavigate } from "react-router-dom";
import {
  StatusChip,
  ConfidenceChip,
  TraceToSource,
} from "@/components/vocab";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MaterialityBadge } from "@/components/control/MaterialityBadge";
import { getActionReconstruction } from "@/data/controlPlane";
import { agentsById } from "@/data/agents";
import { fmtMoney } from "@/lib/format";
import { useCurrencyStore } from "@/lib/stores";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Check,
  X,
  FileText,
  BookMarked,
  History,
  ShieldCheck,
  Lock,
  FileArchive,
  Bot,
} from "lucide-react";
import type { ReactNode } from "react";

const EVIDENCE_ICON = {
  source: FileText,
  policy: BookMarked,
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

export function ControlActionDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { ccy } = useCurrencyStore();
  const recon = id ? getActionReconstruction(id) : undefined;

  if (!recon) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate("/control")}>
          <ArrowLeft className="h-4 w-4" />
          Control Plane
        </Button>
        <Card className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <Activity className="h-8 w-8 text-muted-foreground" />
          <div className="text-sm font-medium">Action not found</div>
        </Card>
      </div>
    );
  }

  const { action, evidence, authTrail, evidenceHash } = recon;
  const agent = agentsById[action.agentId];

  return (
    <div className="space-y-5">
      <button
        onClick={() => navigate("/control")}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Control Plane
      </button>

      {/* Header */}
      <Card className="p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-info-subtle text-info-foreground">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-mono text-base font-semibold tracking-tight">
                  {action.id}
                </h1>
                <StatusChip status={action.outcome} />
              </div>
              <div className="mt-1 text-sm text-muted-foreground">
                {action.action} · {action.agentName} · {action.entityId} ·{" "}
                {action.dateLabel} {action.timeLabel}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
            <HeaderStat label="Target">
              <span className="font-mono text-xs">{action.targetSystem}</span>
            </HeaderStat>
            <HeaderStat label="Materiality">
              <div className="flex items-center gap-1.5">
                <MaterialityBadge band={action.materialityBand} />
                <span className="tnum text-xs">
                  {fmtMoney(action.materialityUSD, ccy)}
                </span>
              </div>
            </HeaderStat>
            <HeaderStat label="Reversible">
              {action.reversible ? (
                <span className="inline-flex items-center gap-1 text-xs text-ok-foreground">
                  <Check className="h-3.5 w-3.5" /> Yes
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <X className="h-3.5 w-3.5" /> No
                </span>
              )}
            </HeaderStat>
            <HeaderStat label="Confidence">
              <ConfidenceChip score={action.confidence} showIcon={false} />
            </HeaderStat>
          </div>
        </div>
      </Card>

      {/* Before → After */}
      <Card>
        <CardHeader className="border-b border-border/70 py-2.5">
          <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            State Reconstruction
          </CardTitle>
        </CardHeader>
        <div className="grid grid-cols-1 items-stretch gap-0 md:grid-cols-[1fr_auto_1fr]">
          <div className="p-5">
            <div className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
              Before
            </div>
            <div className="mt-2 rounded-lg border border-border bg-muted/40 p-4">
              <div className="text-sm font-medium">{action.beforeState}</div>
              <div className="mt-1 font-mono text-2xs text-muted-foreground">
                {action.entityId} · {action.targetSystem}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-center px-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card">
              <ArrowRight className="h-4 w-4 text-primary" />
            </div>
          </div>
          <div className="p-5">
            <div className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
              After
            </div>
            <div className="mt-2 rounded-lg border border-ok/30 bg-ok-subtle/50 p-4">
              <div className="text-sm font-medium text-ok-foreground">
                {action.afterState}
              </div>
              <div className="mt-1 font-mono text-2xs text-muted-foreground">
                Authorized by {action.authBy}
              </div>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Evidence set */}
        <Card className="lg:col-span-2">
          <CardHeader className="border-b border-border/70 py-2.5">
            <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Evidence Set
            </CardTitle>
          </CardHeader>
          <div className="grid grid-cols-1 divide-y divide-border/60 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {evidence.map((e) => {
              const Icon = EVIDENCE_ICON[e.kind];
              return (
                <div key={e.kind} className="p-4">
                  <div className="flex h-7 w-7 items-center justify-center rounded-md bg-secondary text-muted-foreground">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="mt-2 text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {e.label}
                  </div>
                  <div className="mt-0.5 font-mono text-xs font-medium">
                    {e.ref}
                  </div>
                  <p className="mt-1 text-2xs text-muted-foreground">{e.detail}</p>
                  <TraceToSource
                    sourceRef={e.ref}
                    figureId={e.figureId}
                    label={e.figureId ? "Trace lineage" : "Open evidence"}
                    className="mt-1.5"
                  />
                </div>
              );
            })}
          </div>
        </Card>

        {/* Authorization trail */}
        <Card>
          <CardHeader className="border-b border-border/70 py-2.5">
            <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Authorization Trail
            </CardTitle>
          </CardHeader>
          <div className="p-4">
            <ol>
              {authTrail.map((s, i) => {
                const last = i === authTrail.length - 1;
                return (
                  <li key={i} className="flex gap-3 pb-4 last:pb-0">
                    <div className="flex flex-col items-center">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-ok/40 bg-ok-subtle text-ok-foreground">
                        <Check className="h-3 w-3" />
                      </div>
                      {!last && <div className="mt-1 w-px flex-1 bg-border" />}
                    </div>
                    <div className="-mt-0.5 flex-1">
                      <div className="text-xs font-medium">{s.title}</div>
                      <p className="mt-0.5 text-2xs text-muted-foreground">
                        {s.detail}
                      </p>
                      <span className="mt-0.5 inline-block font-mono text-2xs text-muted-foreground">
                        {s.actor}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </Card>
      </div>

      {/* Reproducible without model weights */}
      <Card className="border-primary/20">
        <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold">
                Reconstructable without model weights
                <Badge variant="info" className="gap-1">
                  <Lock className="h-3 w-3" />
                  {evidenceHash}
                </Badge>
              </div>
              <p className="mt-1 max-w-2xl text-xs text-muted-foreground">
                This action replays deterministically from its logged inputs, the
                referenced policy ({recon.evidence[1].ref}) and the Group's
                posting rules — the model is not in the reproduction path. An
                auditor can regenerate the exact before → after independently,
                using only the evidence pack.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              onClick={() => navigate("/audit")}
            >
              Open in Audit
            </Button>
            <Button
              onClick={() =>
                toast("Evidence pack generated", {
                  description: `${action.id}.zip — source document, policy, prior-period comparator, authorization trail and before/after states. Reproducible without model weights.`,
                  tone: "ok",
                })
              }
            >
              <FileArchive className="h-4 w-4" />
              Reproduce for auditor
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
