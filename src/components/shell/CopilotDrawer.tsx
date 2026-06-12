import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Sparkles, Maximize2, X } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CopilotThread, CopilotComposer } from "@/components/copilot";
import { useCopilotStore } from "@/lib/copilotStore";
import { cn } from "@/lib/utils";

/**
 * Ask LedgerAlpha — the copilot drawer, available on every route. ⌘J (Ctrl+J)
 * toggles it; "expand to full page" navigates to /copilot. The drawer and the
 * page share useCopilotStore.transcript.
 */
export function CopilotDrawer() {
  const open = useCopilotStore((s) => s.open);
  const toggle = useCopilotStore((s) => s.toggle);
  const close = useCopilotStore((s) => s.close);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // ⌘J / Ctrl+J toggles anywhere; Escape closes when open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        toggle();
      } else if (e.key === "Escape" && useCopilotStore.getState().open) {
        close();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, close]);

  // The full page is the drawer's expanded form — don't overlay it there.
  const onCopilotPage = pathname === "/copilot";

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={close}
        className={cn(
          "fixed inset-0 z-40 bg-foreground/20 backdrop-blur-[1px] transition-opacity",
          open && !onCopilotPage
            ? "opacity-100"
            : "pointer-events-none opacity-0"
        )}
      />

      {/* Panel */}
      <aside
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-full max-w-[460px] flex-col border-l border-border bg-background shadow-2xl transition-transform duration-200 ease-out",
          open && !onCopilotPage ? "translate-x-0" : "translate-x-full"
        )}
        aria-hidden={!open || onCopilotPage}
      >
        {/* Header */}
        <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-border px-4">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Sparkles className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1 leading-none">
            <div className="text-sm font-semibold">Ask LedgerAlpha</div>
            <div className="mt-0.5 text-2xs text-muted-foreground">
              Grounded · cited · approval-gated
            </div>
          </div>
          <button
            onClick={() => {
              close();
              navigate("/copilot");
            }}
            title="Expand to full page"
            className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
          <button
            onClick={close}
            title="Close (Esc)"
            className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Transcript */}
        <ScrollArea className="flex-1">
          <div className="px-4 py-4">
            <CopilotThread />
          </div>
        </ScrollArea>

        {/* Composer */}
        <div className="shrink-0 border-t border-border bg-card/40 px-4 py-3">
          <CopilotComposer />
        </div>
      </aside>
    </>
  );
}
