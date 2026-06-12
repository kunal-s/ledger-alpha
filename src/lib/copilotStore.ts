import { create } from "zustand";
import {
  answerFor,
  buildSeedTranscript,
  nextTurnId,
  retrievalStepsFor,
  type AssistantTurn,
  type CopilotTurn,
} from "@/data/copilot";

// ----------------------------------------------------------------------------
// Ask LedgerAlpha copilot — drawer state + shared transcript. The drawer (⌘J,
// every route) and the full /copilot page read the same transcript, so a
// question asked in one shows in the other. In-memory; resets on reload.
//
// Answers don't pop in: each ask first works through a retrieval trace
// (routing → retrieving → searching → grounding), then streams the grounded
// answer in paragraph-by-paragraph — so it reads like a RAG engine collecting
// evidence before responding.
// ----------------------------------------------------------------------------

// Pacing (ms). Kept snappy enough for a 30s demo.
const STEP_MS = 480; // between retrieval steps
const PARA_MS = 420; // between answer paragraphs

interface CopilotState {
  open: boolean;
  transcript: CopilotTurn[];
  /** Bumped on every transcript change so views auto-scroll to the newest. */
  revision: number;
  toggle: () => void;
  openDrawer: () => void;
  close: () => void;
  setOpen: (open: boolean) => void;
  ask: (question: string) => void;
  reset: () => void;
}

export const useCopilotStore = create<CopilotState>((set, get) => {
  // Patch a single in-flight turn by id and bump the revision.
  const patch = (id: string, partial: Partial<AssistantTurn>) =>
    set((s) => ({
      revision: s.revision + 1,
      transcript: s.transcript.map((t) =>
        t.id === id && t.role === "assistant" ? { ...t, ...partial } : t
      ),
    }));

  return {
    open: false,
    transcript: buildSeedTranscript(),
    revision: 0,
    toggle: () => set((s) => ({ open: !s.open })),
    openDrawer: () => set({ open: true }),
    close: () => set({ open: false }),
    setOpen: (open) => set({ open }),
    ask: (question) => {
      const text = question.trim();
      if (!text) return;

      const user: CopilotTurn = { id: nextTurnId(), role: "user", text };
      const full = answerFor(text);
      const steps = retrievalStepsFor(full);

      // Append the user turn + a "thinking" assistant turn (no answer yet).
      const thinking: AssistantTurn = {
        ...full,
        steps,
        revealedSteps: 0,
        answered: false,
        revealedParagraphs: 0,
      };
      set((s) => ({
        transcript: [...s.transcript, user, thinking],
        revision: s.revision + 1,
      }));

      const id = full.id;

      // Reveal retrieval steps one at a time.
      steps.forEach((_, i) => {
        setTimeout(() => patch(id, { revealedSteps: i + 1 }), STEP_MS * (i + 1));
      });

      // Then start the answer and stream paragraphs in.
      const answerStart = STEP_MS * (steps.length + 1);
      setTimeout(
        () => patch(id, { answered: true, revealedParagraphs: 1 }),
        answerStart
      );
      for (let p = 1; p < full.paragraphs.length; p++) {
        setTimeout(
          () => patch(id, { revealedParagraphs: p + 1 }),
          answerStart + PARA_MS * p
        );
      }
    },
    reset: () => set({ transcript: buildSeedTranscript(), revision: get().revision + 1 }),
  };
});
