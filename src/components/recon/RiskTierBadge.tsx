import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ReconRiskTier } from "@/types";

const MAP: Record<ReconRiskTier, { variant: "ok" | "warn" | "danger"; label: string }> = {
  Low: { variant: "ok", label: "Low" },
  Medium: { variant: "warn", label: "Medium" },
  High: { variant: "danger", label: "High" },
};

export function RiskTierBadge({
  tier,
  className,
}: {
  tier: ReconRiskTier;
  className?: string;
}) {
  const m = MAP[tier];
  return (
    <Badge variant={m.variant} className={cn("uppercase tracking-wide", className)}>
      {m.label} risk
    </Badge>
  );
}
