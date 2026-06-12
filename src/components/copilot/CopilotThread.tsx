import { useEffect, useRef } from "react";
import { CopilotMessage } from "@/components/copilot/CopilotMessage";
import { useCopilotStore } from "@/lib/copilotStore";
import { cn } from "@/lib/utils";

/** Scrollable transcript — auto-scrolls to the newest turn on each ask. */
export function CopilotThread({ className }: { className?: string }) {
  const transcript = useCopilotStore((s) => s.transcript);
  const lastAskedAt = useCopilotStore((s) => s.lastAskedAt);
  const open = useCopilotStore((s) => s.open);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [lastAskedAt, open]);

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {transcript.map((turn) => (
        <CopilotMessage key={turn.id} turn={turn} />
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
