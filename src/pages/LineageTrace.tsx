import { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { TraceToSource } from "@/components/vocab";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LineageGraph } from "@/components/lineage/LineageGraph";
import { getLineage, type LineageKind } from "@/data/lineage";
import { fmtMoney } from "@/lib/format";
import { useCurrencyStore } from "@/lib/stores";
import { toast } from "@/lib/toast";
import {
  GitBranch,
  ArrowLeft,
  ArrowRight,
  FileText,
  Layers,
  BookOpenText,
  FileCheck,
  ExternalLink,
  FileArchive,
} from "lucide-react";

const KIND_ICON: Record<LineageKind, typeof FileText> = {
  disclosure: FileCheck,
  consolidated: Layers,
  journal: BookOpenText,
  source: FileText,
};

const KIND_LABEL: Record<LineageKind, string> = {
  disclosure: "Disclosed note",
  consolidated: "Consolidated figure",
  journal: "Entity journal",
  source: "Source document",
};

export function LineageTrace() {
  const { figureId } = useParams<{ figureId: string }>();
  const navigate = useNavigate();
  const { ccy } = useCurrencyStore();

  const lineage = useMemo(
    () => (figureId ? getLineage(figureId) : undefined),
    [figureId]
  );

  const [selectedId, setSelectedId] = useState<string>(
    () => lineage?.nodes[0]?.id ?? ""
  );

  if (!lineage) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate("/lineage")}>
          <ArrowLeft className="h-4 w-4" />
          Lineage
        </Button>
        <Card className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <GitBranch className="h-8 w-8 text-muted-foreground" />
          <div className="text-sm font-medium">Figure not found</div>
        </Card>
      </div>
    );
  }

  const { figure, nodes } = lineage;
  const selected = nodes.find((n) => n.id === selectedId) ?? nodes[0];
  const SelIcon = KIND_ICON[selected.kind];

  // The backward path from the disclosed note to the deepest source (breadcrumb).
  const depthChain = ["disclosure", "consolidated", "journal", "source"] as const;

  return (
    <div className="space-y-5">
      <button
        onClick={() => navigate("/lineage")}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Lineage
      </button>

      {/* Header */}
      <Card className="p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <GitBranch className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-semibold tracking-tight">
                  {figure.label}
                </h1>
                <Badge variant="outline">{figure.note}</Badge>
                <Badge variant="info">{figure.standard}</Badge>
              </div>
              <div className="mt-1 text-sm text-muted-foreground">
                {figure.statement} · {figure.account} · disclosed value{" "}
                <span className="font-semibold text-foreground tnum">
                  {fmtMoney(figure.valueUSD, ccy)}
                </span>
              </div>
              {/* Backward chain breadcrumb */}
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-2xs text-muted-foreground">
                {depthChain.map((k, i) => (
                  <span key={k} className="flex items-center gap-1.5">
                    <span className="rounded bg-secondary px-1.5 py-0.5 font-medium">
                      {KIND_LABEL[k]}
                    </span>
                    {i < depthChain.length - 1 && (
                      <ArrowRight className="h-3 w-3" />
                    )}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <Button
            onClick={() =>
              toast("Evidence pack generated", {
                description: `${figure.label} — full lineage from disclosure to source documents exported for the auditor.`,
                tone: "ok",
              })
            }
          >
            <FileArchive className="h-4 w-4" />
            Export lineage
          </Button>
        </div>
      </Card>

      {/* Graph */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
          <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Lineage Graph — disclosed note → source document
          </CardTitle>
          <span className="text-2xs text-muted-foreground">
            Representative journals shown · click any node to inspect
          </span>
        </CardHeader>
        <div className="p-4">
          <LineageGraph
            lineage={lineage}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </div>
      </Card>

      {/* Selected node detail */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
          <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <SelIcon className="h-4 w-4 text-foreground" />
            {KIND_LABEL[selected.kind]}
          </CardTitle>
          <TraceToSource sourceRef={selected.ref} label="Open evidence" />
        </CardHeader>
        <div className="grid grid-cols-1 gap-0 md:grid-cols-[1fr_auto]">
          <div className="p-4">
            <div className="font-mono text-sm font-semibold">{selected.title}</div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              {selected.subtitle}
            </div>
            {selected.valueUSD != null && (
              <div className="mt-2 text-lg font-semibold tnum">
                {fmtMoney(selected.valueUSD, ccy)}
              </div>
            )}
            <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
              {selected.details.map((d) => (
                <div key={d.label}>
                  <div className="text-2xs uppercase tracking-wide text-muted-foreground">
                    {d.label}
                  </div>
                  <div className="text-xs font-medium">{d.value}</div>
                </div>
              ))}
            </div>
          </div>
          {selected.route && (
            <div className="flex items-center border-t border-border/70 p-4 md:border-l md:border-t-0">
              <Button
                variant="outline"
                onClick={() => navigate(selected.route!)}
              >
                Open in {selected.route.replace("/", "")}
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
