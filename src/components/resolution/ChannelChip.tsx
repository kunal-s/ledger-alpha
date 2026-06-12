import { cn } from "@/lib/utils";
import { Mail, MessageSquare, Hash, Globe, StickyNote } from "lucide-react";
import type { Channel } from "@/data/resolution";

const MAP: Record<Channel, { icon: typeof Mail; cls: string }> = {
  Email: { icon: Mail, cls: "bg-info-subtle text-info-foreground" },
  Teams: { icon: MessageSquare, cls: "bg-primary/10 text-primary" },
  Slack: { icon: Hash, cls: "bg-warn-subtle text-warn-foreground" },
  "Vendor portal": { icon: Globe, cls: "bg-ok-subtle text-ok-foreground" },
  "Internal note": { icon: StickyNote, cls: "bg-secondary text-muted-foreground" },
};

export function ChannelChip({
  channel,
  className,
  iconOnly,
}: {
  channel: Channel;
  className?: string;
  iconOnly?: boolean;
}) {
  const m = MAP[channel];
  const Icon = m.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-2xs font-medium",
        m.cls,
        className
      )}
      title={channel}
    >
      <Icon className="h-3 w-3" />
      {!iconOnly && channel}
    </span>
  );
}
