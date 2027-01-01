import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { TimerSession } from "@/types";
import { uid, toNaiveISO } from "@/lib/utils";
import { useScheduleStore } from "@/stores/scheduleStore";
import { useProgressStore } from "@/stores/progressStore";

/** Keep only a running session when restoring from localStorage. */
export function sanitizeActiveTimer(session: TimerSession | null | undefined): TimerSession | null {
  if (!session || session.endedAt != null) return null;
  if (!Number.isFinite(session.startedAt) || session.startedAt <= 0) return null;
  return session;
}

const MIN_SAVE_MS = 60_000;

interface TimerState {
  active: TimerSession | null;
  title: string;
  history: TimerSession[];
  setTitle: (title: string) => void;
  start: () => void;
  /** Ends the session; anything over a minute goes to the calendar as Learning. */
  stop: () => TimerSession | null;
}

export const useTimerStore = create<TimerState>()(
  persist(
    (set, get) => ({
      active: null,
      title: "",
      history: [],

      setTitle: (title) => set({ title }),

      start: () => {
        const session: TimerSession = {
          id: uid("timer"),
          title: get().title.trim() || "Focus session",
          category: "learning",
          track: "",
          kind: "stopwatch",
          startedAt: Date.now(),
          endedAt: null,
          savedToCalendar: false,
        };
        set({ active: session });
      },

      stop: () => {
        const { active } = get();
        if (!active) return null;

        const endedAt = Date.now();
        const durationMs = endedAt - active.startedAt;
        let calendarEventId: string | undefined;
        let logId: string | undefined;

        if (durationMs >= MIN_SAVE_MS) {
          calendarEventId = useScheduleStore.getState().addEvent({
            title: active.title,
            category: active.category,
            start: toNaiveISO(new Date(active.startedAt)),
            end: toNaiveISO(new Date(endedAt)),
            status: "done",
            priority: 3,
          });
          logId = useProgressStore
            .getState()
            .addLog(`Timer: ${active.title}`, {
              calendarEventId,
              timerSessionId: active.id,
            });
        }

        const session: TimerSession = {
          ...active,
          endedAt,
          savedToCalendar: Boolean(calendarEventId),
          calendarEventId,
          logId,
        };

        set((s) => ({
          active: null,
          history: [session, ...s.history].slice(0, 50),
        }));

        return session;
      },
    }),
    {
      name: "mdp-timer",
      partialize: (s) => ({ title: s.title, history: s.history, active: s.active }),
      onRehydrateStorage: () => (state) => {
        if (state) state.active = sanitizeActiveTimer(state.active);
      },
    }
  )
);

export function formatTimerElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
