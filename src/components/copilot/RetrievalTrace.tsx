import { Loader2, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RetrievalStep } from "@/data/copilot";

/**
 * The retrieval trace the copilot works through before answering — routing,
 * retrieving from the data layer, searching the knowledge layer, grounding.
 * Steps reveal one at a time; the latest spins, earlier ones are checked off.
 */
export function RetrievalTrace({
  steps,
  revealed,
}: {
  steps: RetrievalStep[];
  revealed: number;
}) {
  const shown = steps.slice(0, Math.max(revealed, 1));
  return (
    <div className="rounded-2xl rounded-tl-sm border border-border bg-card px-3.5 py-3">
      <div className="flex flex-col gap-2">
        {shown.map((step, i) => {
          const done = i < revealed - 1;
          return (
            <div
              key={i}
              className="flex items-center gap-2 text-xs animate-in fade-in slide-in-from-bottom-1 duration-300"
            >
              <span
                className={cn(
                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-full",
                  done ? "text-ok-foreground" : "text-primary"
                )}
              >
                {done ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
              </span>
              <span className={cn("font-medium", done && "text-muted-foreground")}>
                {step.label}
              </span>
              {step.detail && (
                <span className="truncate text-2xs text-muted-foreground">
                  · {step.detail}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
