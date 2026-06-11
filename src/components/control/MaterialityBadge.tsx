import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { MaterialityBand } from "@/data/controlPlane";

const MAP: Record<MaterialityBand, { variant: "ok" | "warn" | "danger"; label: string }> = {
  Below: { variant: "ok", label: "Below" },
  At: { variant: "warn", label: "At" },
  Above: { variant: "danger", label: "Above" },
};

export function MaterialityBadge({
  band,
  className,
}: {
  band: MaterialityBand;
  className?: string;
}) {
  const m = MAP[band];
  return (
    <Badge variant={m.variant} className={cn(className)} title="vs materiality threshold">
      {m.label}
    </Badge>
  );
}
