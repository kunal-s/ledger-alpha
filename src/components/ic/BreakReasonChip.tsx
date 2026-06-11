import { cn } from "@/lib/utils";
import { Percent, CalendarClock, FolderTree, FileX } from "lucide-react";
import type { IcBreakReason } from "@/types";

const MAP: Record<
  IcBreakReason,
  { icon: typeof Percent; cls: string; dot: string }
> = {
  Rate: { icon: Percent, cls: "text-warn-foreground bg-warn-subtle", dot: "bg-warn" },
  Date: { icon: CalendarClock, cls: "text-info-foreground bg-info-subtle", dot: "bg-info" },
  Account: { icon: FolderTree, cls: "text-secondary-foreground bg-secondary", dot: "bg-muted-foreground" },
  "Missing entry": { icon: FileX, cls: "text-danger-foreground bg-danger-subtle", dot: "bg-danger" },
};

export function BreakReasonChip({
  reason,
  className,
}: {
  reason: IcBreakReason;
  className?: string;
}) {
  const m = MAP[reason];
  const Icon = m.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-2xs font-medium",
        m.cls,
        className
      )}
    >
      <Icon className="h-3 w-3" />
      {reason}
    </span>
  );
}
