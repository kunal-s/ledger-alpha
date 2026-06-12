import { PageHeader } from "@/components/vocab";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CopilotThread, CopilotComposer } from "@/components/copilot";
import { useCopilotStore } from "@/lib/copilotStore";
import { SUGGESTED_PROMPTS } from "@/data/copilot";
import {
  Sparkles,
  RotateCcw,
  Database,
  BookMarked,
  Cpu,
  ShieldCheck,
} from "lucide-react";

function GroundingRow({
  icon,
  title,
  detail,
}: {
  icon: React.ReactNode;
  title: string;
  detail: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-secondary text-muted-foreground">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-xs font-semibold">{title}</div>
        <div className="mt-0.5 text-2xs text-muted-foreground">{detail}</div>
      </div>
    </div>
  );
}

export function Copilot() {
  const reset = useCopilotStore((s) => s.reset);
  const ask = useCopilotStore((s) => s.ask);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Ask LedgerAlpha"
        description="Ask the golden source in plain English, get a cited answer you can click to source, and turn it into an approval-gated action. Grounded on the Unified Data Layer and Knowledge Layer, routed via the Model Hub."
        icon={<Sparkles className="h-5 w-5" />}
        actions={
          <Button variant="outline" size="sm" onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            Reset thread
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Conversation */}
        <Card className="flex flex-col overflow-hidden lg:col-span-2">
          <ScrollArea className="h-[58vh]">
            <div className="px-4 py-4">
              <CopilotThread />
            </div>
          </ScrollArea>
          <div className="shrink-0 border-t border-border bg-card/40 px-4 py-3">
            <CopilotComposer />
          </div>
        </Card>

        {/* How it works */}
        <div className="space-y-4">
          <Card className="p-4">
            <div className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
              Grounded on
            </div>
            <div className="mt-3 space-y-3">
              <GroundingRow
                icon={<Database className="h-3.5 w-3.5" />}
                title="Unified Data Layer"
                detail="Reconciliations, journals, intercompany, consolidation and the control plane — the canonical model."
              />
              <GroundingRow
                icon={<BookMarked className="h-3.5 w-3.5" />}
                title="Knowledge Layer"
                detail="The governed RAG store — accounting manual, tax rulings, standards and authority schedules."
              />
              <GroundingRow
                icon={<Cpu className="h-3.5 w-3.5" />}
                title="Model Hub routing"
                detail="Bounded lookups run on the in-VPC segment SLM; open-ended reasoning escalates to Claude on Bedrock."
              />
              <GroundingRow
                icon={<ShieldCheck className="h-3.5 w-3.5" />}
                title="Approval-gated"
                detail="Proposed actions route into four-eyes approval and never auto-execute."
              />
            </div>
          </Card>

          <Card className="p-4">
            <div className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
              Try asking
            </div>
            <div className="mt-2.5 space-y-1.5">
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p}
                  onClick={() => ask(p)}
                  className="block w-full rounded-md border border-border bg-card px-2.5 py-1.5 text-left text-xs text-foreground transition-colors hover:border-ring/40 hover:bg-accent"
                >
                  {p}
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
