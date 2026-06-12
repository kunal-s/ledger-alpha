import { create } from "zustand";
import {
  answerFor,
  buildSeedTranscript,
  nextTurnId,
  type CopilotTurn,
} from "@/data/copilot";

// ----------------------------------------------------------------------------
// Ask LedgerAlpha copilot — drawer state + shared transcript. The drawer (⌘J,
// every route) and the full /copilot page read the same transcript, so a
// question asked in one shows in the other. In-memory; resets on reload.
// ----------------------------------------------------------------------------
interface CopilotState {
  open: boolean;
  transcript: CopilotTurn[];
  /** Monotonic counter bumped on each ask — lets views auto-scroll to newest. */
  lastAskedAt: number;
  toggle: () => void;
  openDrawer: () => void;
  close: () => void;
  setOpen: (open: boolean) => void;
  ask: (question: string) => void;
  reset: () => void;
}

export const useCopilotStore = create<CopilotState>((set) => ({
  open: false,
  transcript: buildSeedTranscript(),
  lastAskedAt: 0,
  toggle: () => set((s) => ({ open: !s.open })),
  openDrawer: () => set({ open: true }),
  close: () => set({ open: false }),
  setOpen: (open) => set({ open }),
  ask: (question) => {
    const text = question.trim();
    if (!text) return;
    const user: CopilotTurn = { id: nextTurnId(), role: "user", text };
    const assistant = answerFor(text);
    set((s) => ({
      transcript: [...s.transcript, user, assistant],
      lastAskedAt: s.lastAskedAt + 1,
    }));
  },
  reset: () =>
    set({ transcript: buildSeedTranscript(), lastAskedAt: 0 }),
}));
