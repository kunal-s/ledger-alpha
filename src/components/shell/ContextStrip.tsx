import { VITAL_SIGNS } from "@/data";
import { fmtInt } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Vital {
  label: string;
  value: string;
  sub?: string;
  tone?: "ok" | "warn" | "danger" | "info" | "neutral";
}

const toneCls: Record<NonNullable<Vital["tone"]>, string> = {
  ok: "text-ok-foreground",
  warn: "text-warn-foreground",
  danger: "text-danger-foreground",
  info: "text-info-foreground",
  neutral: "text-foreground",
};

export function ContextStrip() {
  const v = VITAL_SIGNS;
  const vitals: Vital[] = [
    {
      label: "Days to close",
      value: v.daysToClose.toFixed(1),
      sub: `target ${v.daysToCloseTarget.toFixed(1)}`,
      tone: "warn",
    },
    {
      label: "Auto-certified",
      value: `${v.autoCertifiedPct.toFixed(1)}%`,
      tone: "ok",
    },
    {
      label: "JEs automated",
      value: `${v.jesAutomatedPct.toFixed(1)}%`,
      tone: "ok",
    },
    {
      label: "Open exceptions",
      value: fmtInt(v.openExceptions),
      tone: "danger",
    },
    {
      label: "Agent actions today",
      value: fmtInt(v.agentActionsToday),
      tone: "info",
    },
    {
      label: "IC mismatches",
      value: `${v.icMismatchPct.toFixed(1)}%`,
      tone: "warn",
    },
  ];

  return (
    <div className="flex h-11 shrink-0 items-stretch overflow-x-auto border-b border-border bg-card/60 scrollbar-thin">
      {vitals.map((vital, i) => (
        <div
          key={vital.label}
          className={cn(
            "flex min-w-max items-center gap-2 whitespace-nowrap px-4",
            i !== vitals.length - 1 && "border-r border-border/60"
          )}
        >
          <span className="text-2xs uppercase tracking-wide text-muted-foreground">
            {vital.label}
          </span>
          <span
            className={cn(
              "text-sm font-semibold tnum",
              toneCls[vital.tone ?? "neutral"]
            )}
          >
            {vital.value}
          </span>
          {vital.sub && (
            <span className="text-2xs text-muted-foreground tnum">
              {vital.sub}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
