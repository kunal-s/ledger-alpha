import { useNavigate } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { FilePlus2, MessagesSquare, ArrowUpRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCopilotStore } from "@/lib/copilotStore";
import { toast } from "@/lib/toast";
import type { ProposedAction, ProposedActionKind } from "@/data/copilot";

const ICONS: Record<ProposedActionKind, LucideIcon> = {
  "draft-je": FilePlus2,
  "open-case": MessagesSquare,
  escalate: ArrowUpRight,
};

/**
 * Proposed-action card — the copilot can PROPOSE work but never executes it.
 * The CTA logs the proposal to the Control Plane and routes into the normal
 * four-eyes approval surface.
 */
export function ProposedActionCard({ action }: { action: ProposedAction }) {
  const navigate = useNavigate();
  const close = useCopilotStore((s) => s.close);
  const Icon = ICONS[action.kind];

  return (
    <div className="mt-2.5 rounded-lg border border-primary/30 bg-primary/[0.04] p-3">
      <div className="flex items-start gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wide text-primary">
            Proposed action
          </div>
          <div className="mt-0.5 text-sm font-semibold">{action.title}</div>
          <div className="mt-0.5 text-2xs text-muted-foreground">
            {action.detail}
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-2xs text-muted-foreground">
          <ShieldCheck className="h-3 w-3 text-ok-foreground" />
          Never auto-executes
        </span>
        <Button
          size="sm"
          onClick={() => {
            toast("Proposed to Control Plane", {
              description: `${action.controlRef} logged · routed to four-eyes approval. Nothing posted autonomously.`,
              tone: "info",
            });
            if (action.to) {
              close();
              navigate(action.to);
            }
          }}
        >
          {action.cta}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
