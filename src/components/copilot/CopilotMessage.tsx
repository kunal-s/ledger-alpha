import { Sparkles } from "lucide-react";
import { ConfidenceChip } from "@/components/vocab";
import { ModelRouteBadge } from "@/components/copilot/ModelRouteBadge";
import { CitationChips } from "@/components/copilot/CitationChips";
import { ResultTable } from "@/components/copilot/ResultTable";
import { ProposedActionCard } from "@/components/copilot/ProposedActionCard";
import type { CopilotTurn } from "@/data/copilot";

/** Renders a single transcript turn — user bubble or grounded assistant turn. */
export function CopilotMessage({ turn }: { turn: CopilotTurn }) {
  if (turn.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3.5 py-2 text-sm text-primary-foreground">
          {turn.text}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Sparkles className="h-3 w-3" />
        </span>
        <span className="text-xs font-semibold">LedgerAlpha</span>
        <ModelRouteBadge route={turn.route} />
        <ConfidenceChip score={turn.confidence} />
      </div>

      <div className="rounded-2xl rounded-tl-sm border border-border bg-card px-3.5 py-3">
        <div className="space-y-2 text-sm leading-relaxed text-foreground">
          {turn.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        {turn.table && <ResultTable data={turn.table} />}
        {turn.action && <ProposedActionCard action={turn.action} />}
        <CitationChips citations={turn.citations} />
      </div>
    </div>
  );
}
