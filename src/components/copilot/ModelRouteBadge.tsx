import { Cpu, Sparkles } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { RouteInfo } from "@/data/copilot";

/**
 * Model-route badge — shows which tier served the turn. The Model Hub routes
 * bounded, high-confidence lookups to the in-VPC segment SLM and escalates
 * open-ended reasoning to Claude on Bedrock.
 */
export function ModelRouteBadge({ route }: { route: RouteInfo }) {
  const isSlm = route.route === "SLM";
  const Icon = isSlm ? Cpu : Sparkles;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-2xs font-medium",
            isSlm
              ? "border-info/30 bg-info-subtle text-info-foreground"
              : "border-primary/30 bg-primary/10 text-primary"
          )}
        >
          <Icon className="h-3 w-3" />
          {isSlm ? "SLM" : "Claude"} · {route.model}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">
        <div className="font-medium">
          {route.model} · {route.locus}
        </div>
        <div className="mt-0.5 text-muted-foreground">{route.reason}</div>
      </TooltipContent>
    </Tooltip>
  );
}
