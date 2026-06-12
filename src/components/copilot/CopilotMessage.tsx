import { Sparkles } from "lucide-react";
import { ConfidenceChip } from "@/components/vocab";
import { ModelRouteBadge } from "@/components/copilot/ModelRouteBadge";
import { CitationChips } from "@/components/copilot/CitationChips";
import { ResultTable } from "@/components/copilot/ResultTable";
import { ProposedActionCard } from "@/components/copilot/ProposedActionCard";
import { RetrievalTrace } from "@/components/copilot/RetrievalTrace";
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

  // Streaming state — undefined on seeded/finished turns means "fully shown".
  const answered = turn.answered ?? true;
  const revealedParas = turn.revealedParagraphs ?? turn.paragraphs.length;
  const fullyAnswered = answered && revealedParas >= turn.paragraphs.length;
  const streaming = answered && !fullyAnswered;

  // Still retrieving — show only the trace.
  if (!answered && turn.steps) {
    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Sparkles className="h-3 w-3" />
          </span>
          <span className="text-xs font-semibold">LedgerAlpha</span>
          <ModelRouteBadge route={turn.route} />
        </div>
        <RetrievalTrace steps={turn.steps} revealed={turn.revealedSteps ?? 0} />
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
        {fullyAnswered && <ConfidenceChip score={turn.confidence} />}
      </div>

      <div className="rounded-2xl rounded-tl-sm border border-border bg-card px-3.5 py-3">
        <div className="space-y-2 text-sm leading-relaxed text-foreground">
          {turn.paragraphs.slice(0, revealedParas).map((p, i) => (
            <p
              key={i}
              className="animate-in fade-in slide-in-from-bottom-1 duration-300"
            >
              {p}
              {streaming && i === revealedParas - 1 && (
                <span className="ml-0.5 inline-block h-3.5 w-1.5 translate-y-0.5 animate-pulse rounded-sm bg-primary/60 align-middle" />
              )}
            </p>
          ))}
        </div>

        {/* Result table, proposed action and citations land once the answer
            has fully streamed in — so it reads as a sequential response. */}
        {fullyAnswered && (
          <div className="animate-in fade-in duration-300">
            {turn.table && <ResultTable data={turn.table} />}
            {turn.action && <ProposedActionCard action={turn.action} />}
            <CitationChips citations={turn.citations} />
          </div>
        )}
      </div>
    </div>
  );
}
