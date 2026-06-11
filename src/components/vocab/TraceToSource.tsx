import { cn } from "@/lib/utils";
import { GitBranch } from "lucide-react";
import { toast } from "@/lib/toast";

interface TraceToSourceProps {
  sourceRef: string;
  label?: string;
  className?: string;
}

/** Trace-to-source link — every agent-touched figure carries one (A4). */
export function TraceToSource({
  sourceRef,
  label = "Trace",
  className,
}: TraceToSourceProps) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        toast("Lineage opened", {
          description: `Tracing ${sourceRef} to source system record.`,
          tone: "info",
        });
      }}
      className={cn(
        "inline-flex items-center gap-1 text-2xs font-medium text-info-foreground/90 transition-colors hover:text-info",
        className
      )}
      title={`Trace to source · ${sourceRef}`}
    >
      <GitBranch className="h-3 w-3" />
      {label}
    </button>
  );
}
