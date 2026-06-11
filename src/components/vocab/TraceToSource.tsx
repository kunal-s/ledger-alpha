import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { GitBranch } from "lucide-react";
import { toast } from "@/lib/toast";

interface TraceToSourceProps {
  sourceRef: string;
  /** When set, the trace deep-links into the Lineage trace view for this figure. */
  figureId?: string;
  label?: string;
  className?: string;
}

/**
 * Trace-to-source link — every agent-touched figure carries one (A4).
 * With a `figureId` it deep-links into /lineage/:figureId so "trace" anywhere
 * in the app lands on the lineage graph; otherwise it confirms via toast.
 */
export function TraceToSource({
  sourceRef,
  figureId,
  label = "Trace",
  className,
}: TraceToSourceProps) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        if (figureId) {
          navigate(`/lineage/${figureId}`);
        } else {
          toast("Lineage opened", {
            description: `Tracing ${sourceRef} to source system record.`,
            tone: "info",
          });
        }
      }}
      className={cn(
        "inline-flex items-center gap-1 text-2xs font-medium text-info-foreground/90 transition-colors hover:text-info",
        className
      )}
      title={
        figureId
          ? `Trace ${sourceRef} → lineage`
          : `Trace to source · ${sourceRef}`
      }
    >
      <GitBranch className="h-3 w-3" />
      {label}
    </button>
  );
}
