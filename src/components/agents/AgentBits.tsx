import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Cpu, Sparkles } from "lucide-react";
import type { AgentMaturity, AgentModel } from "@/types";

const MATURITY: Record<
  AgentMaturity,
  { variant: "ok" | "warn" | "info"; label: string }
> = {
  Production: { variant: "ok", label: "Production" },
  Piloting: { variant: "warn", label: "Piloting" },
  Early: { variant: "info", label: "Early" },
};

export function MaturityBadge({
  maturity,
  className,
}: {
  maturity: AgentMaturity;
  className?: string;
}) {
  const m = MATURITY[maturity];
  return (
    <Badge variant={m.variant} className={cn("uppercase tracking-wide", className)}>
      {m.label}
    </Badge>
  );
}

export function ModelChip({
  model,
  className,
}: {
  model: AgentModel;
  className?: string;
}) {
  const isSlm = model === "SLM fine-tune";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border border-border bg-secondary px-1.5 py-0.5 text-2xs font-medium text-secondary-foreground",
        className
      )}
    >
      {isSlm ? (
        <Cpu className="h-3 w-3 text-muted-foreground" />
      ) : (
        <Sparkles className="h-3 w-3 text-info" />
      )}
      {model}
    </span>
  );
}

export function maturityRank(m: AgentMaturity): number {
  return m === "Production" ? 0 : m === "Piloting" ? 1 : 2;
}
