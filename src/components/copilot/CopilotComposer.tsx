import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCopilotStore } from "@/lib/copilotStore";
import { SUGGESTED_PROMPTS } from "@/data/copilot";
import { cn } from "@/lib/utils";

/** Input + suggested-prompt chips. Asks route into the shared transcript. */
export function CopilotComposer({ className }: { className?: string }) {
  const ask = useCopilotStore((s) => s.ask);
  const [value, setValue] = useState("");

  const submit = () => {
    if (!value.trim()) return;
    ask(value);
    setValue("");
  };

  return (
    <div className={cn("space-y-2.5", className)}>
      <div className="flex flex-wrap gap-1.5">
        {SUGGESTED_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => ask(p)}
            className="rounded-full border border-border bg-card px-2.5 py-1 text-2xs font-medium text-muted-foreground transition-colors hover:border-ring/40 hover:text-foreground"
          >
            {p}
          </button>
        ))}
      </div>
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Ask the golden source in plain English…"
          className="h-9"
        />
        <Button type="submit" size="icon" className="h-9 w-9 shrink-0" disabled={!value.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
