import { useState } from "react";
import {
  PageHeader,
  KpiTile,
  StatusChip,
  ConfidenceChip,
} from "@/components/vocab";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DISCLOSURE_NODES,
  nodeById,
  DISCLOSURE_VIEW_STATS,
  type OverlayFlags,
} from "@/data/disclosureView";
import { personName } from "@/data/people";
import { fmtMoney } from "@/lib/format";
import { useCurrencyStore } from "@/lib/stores";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  FileText,
  Bot,
  Tag,
  Check,
  Leaf,
  Calculator,
  LayoutList,
  Sparkles,
} from "lucide-react";

function OverlayBadges({ overlays }: { overlays: OverlayFlags }) {
  return (
    <>
      {overlays.ifrs18 && (
        <Badge variant="info" className="gap-1">
          <LayoutList className="h-3 w-3" />
          IFRS 18
        </Badge>
      )}
      {overlays.pillarTwo && (
        <Badge variant="warn" className="gap-1">
          <Calculator className="h-3 w-3" />
          Pillar Two
        </Badge>
      )}
      {overlays.csrd && (
        <Badge variant="ok" className="gap-1">
          <Leaf className="h-3 w-3" />
          CSRD
        </Badge>
      )}
    </>
  );
}

export function Disclosures() {
  const { ccy } = useCurrencyStore();
  const [selectedId, setSelectedId] = useState(DISCLOSURE_NODES[0].id);
  const node = nodeById[selectedId];

  const statements = DISCLOSURE_NODES.filter((n) => n.kind === "statement");
  const notes = DISCLOSURE_NODES.filter((n) => n.kind === "note");

  return (
    <div className="space-y-5">
      <PageHeader
        title="Statutory & Disclosures"
        description="Primary statements and disclosure notes across IFRS, ESRS and local frameworks. DX-01 Tagwright proposes XBRL tags; humans own the narrative and sign-off."
        icon={<FileText className="h-5 w-5" />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile
          label="Disclosures"
          value={`${DISCLOSURE_VIEW_STATS.total}`}
          sublabel={`${DISCLOSURE_VIEW_STATS.approved} approved`}
          accent="info"
        />
        <KpiTile
          label="Tagged"
          value={`${DISCLOSURE_VIEW_STATS.tagged}`}
          sublabel="iXBRL ready"
          accent="ok"
          icon={<Tag className="h-4 w-4" />}
        />
        <KpiTile
          label="In Review"
          value={`${DISCLOSURE_VIEW_STATS.inReview}`}
          accent="warn"
        />
        <KpiTile
          label="Overlay Flags"
          value={`${DISCLOSURE_VIEW_STATS.ifrs18 + DISCLOSURE_VIEW_STATS.pillarTwo + DISCLOSURE_VIEW_STATS.csrd}`}
          sublabel="IFRS 18 · Pillar Two · CSRD"
          accent="info"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* List */}
        <Card className="lg:col-span-1">
          <CardHeader className="border-b border-border/70 py-2.5">
            <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Statements &amp; Notes
            </CardTitle>
          </CardHeader>
          <div className="max-h-[640px] overflow-y-auto scrollbar-thin">
            <div className="px-2.5 pb-1 pt-2 text-2xs font-semibold uppercase tracking-wider text-slate-400">
              Primary statements
            </div>
            {statements.map((n) => (
              <NodeRow
                key={n.id}
                node={n}
                active={n.id === selectedId}
                onClick={() => setSelectedId(n.id)}
              />
            ))}
            <div className="px-2.5 pb-1 pt-3 text-2xs font-semibold uppercase tracking-wider text-slate-400">
              Notes
            </div>
            {notes.map((n) => (
              <NodeRow
                key={n.id}
                node={n}
                active={n.id === selectedId}
                onClick={() => setSelectedId(n.id)}
              />
            ))}
          </div>
        </Card>

        {/* Viewer */}
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader className="space-y-0 border-b border-border/70 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{node.title}</CardTitle>
                  <div className="mt-0.5 text-2xs text-muted-foreground">
                    {node.standard} · {node.framework} · owner{" "}
                    {personName(node.ownerId)}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <OverlayBadges overlays={node.overlays} />
                  <StatusChip status={node.status} />
                </div>
              </div>
            </CardHeader>
            <div className="p-5">
              {node.lines ? (
                <table className="w-full text-sm">
                  <tbody>
                    {node.lines.map((l) => (
                      <tr
                        key={l.label}
                        className={cn(
                          "border-b border-border/50",
                          l.emphasis && "font-semibold"
                        )}
                      >
                        <td className="py-1.5">{l.label}</td>
                        <td className="py-1.5 text-right tnum">
                          {fmtMoney(l.valueUSD, ccy)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="space-y-2.5">
                  {node.body.map((p, i) => (
                    <p key={i} className="text-xs leading-relaxed text-foreground">
                      {p}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </Card>

          {/* DX-01 tag suggestions */}
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/70 py-2.5">
              <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Sparkles className="h-4 w-4 text-info" />
                DX-01 Tagwright — Tag Suggestions
              </CardTitle>
              <span className="text-2xs text-muted-foreground">
                {node.tags} tags applied
              </span>
            </CardHeader>
            <div className="divide-y divide-border/60">
              {node.tagSuggestions.map((t, i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-2.5">
                  <Tag className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium">
                      {t.concept}
                    </div>
                    <div className="font-mono text-2xs text-muted-foreground">
                      {t.element}
                    </div>
                  </div>
                  <ConfidenceChip score={t.confidence} showIcon={false} />
                  {t.applied ? (
                    <span className="inline-flex items-center gap-1 text-2xs font-medium text-ok-foreground">
                      <Check className="h-3 w-3" />
                      Applied
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-6 px-2 text-2xs"
                      onClick={() =>
                        toast("Tag applied", {
                          description: `${t.element} applied to ${node.title}.`,
                          tone: "ok",
                        })
                      }
                    >
                      Apply
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function NodeRow({
  node,
  active,
  onClick,
}: {
  node: (typeof DISCLOSURE_NODES)[number];
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2 px-3 py-2 text-left transition-colors",
        active ? "bg-primary/10" : "hover:bg-accent/50"
      )}
    >
      {node.kind === "statement" ? (
        <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      ) : (
        <Bot className="h-3.5 w-3.5 shrink-0 text-info" />
      )}
      <div className="min-w-0 flex-1">
        <div
          className={cn(
            "truncate text-xs",
            active ? "font-semibold text-primary" : "font-medium"
          )}
        >
          {node.title}
        </div>
        <div className="text-2xs text-muted-foreground">{node.standard}</div>
      </div>
      <StatusChip status={node.status} dot={false} />
    </button>
  );
}
