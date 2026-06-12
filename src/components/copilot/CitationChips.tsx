import { useNavigate } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import {
  Scale,
  BookOpenText,
  ArrowLeftRight,
  BookMarked,
  MessagesSquare,
  SlidersHorizontal,
  Building2,
  Database,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TraceToSource } from "@/components/vocab";
import type { Citation, CitationKind } from "@/data/copilot";

const ICONS: Record<CitationKind, LucideIcon> = {
  recon: Scale,
  je: BookOpenText,
  ic: ArrowLeftRight,
  policy: BookMarked,
  case: MessagesSquare,
  control: SlidersHorizontal,
  entity: Building2,
  collection: Database,
};

function Chip({ c }: { c: Citation }) {
  const navigate = useNavigate();
  const Icon = ICONS[c.kind];

  // No in-app detail page — fall back to a trace-to-source link.
  if (!c.to) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-1.5 py-0.5 text-2xs font-medium text-muted-foreground">
        <Icon className="h-3 w-3" />
        {c.label}
        <TraceToSource
          sourceRef={c.sourceRef ?? c.label}
          figureId={c.figureId}
          label="Trace"
          className="ml-0.5"
        />
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => navigate(c.to!)}
      title={`Trace to source · ${c.label}`}
      className={cn(
        "inline-flex items-center gap-1 rounded-md border border-border bg-card px-1.5 py-0.5 text-2xs font-medium text-foreground transition-colors hover:border-ring/40 hover:bg-accent"
      )}
    >
      <Icon className="h-3 w-3 text-muted-foreground" />
      {c.label}
    </button>
  );
}

/** Citation cluster — every assistant turn traces back to its sources. */
export function CitationChips({ citations }: { citations: Citation[] }) {
  if (!citations.length) return null;
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2.5">
      <span className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
        Cited
      </span>
      {citations.map((c, i) => (
        <Chip key={`${c.kind}-${i}`} c={c} />
      ))}
    </div>
  );
}
