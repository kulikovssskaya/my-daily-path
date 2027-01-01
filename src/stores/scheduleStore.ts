import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  ScheduleEvent,
  Habit,
  EventStatus,
  EventCategory,
} from "@/types";
import type { AIEvent, AIHabit } from "@/lib/ai/schemas";
import { uid } from "@/lib/utils";
import { eventDayKey, todayKeyFromIso } from "@/lib/planSafety";
import {
  applyAutoLock,
  isLocked,
  touchTimestamp,
  writePermanentArchive,
  removeHabitsFromPermanentArchive,
} from "@/lib/dataProtection";
import {
  mergeSchedulePersistStates,
  type SchedulePersistState,
} from "@/lib/sync/scheduleBlobMerge";
import {
  migrateSchedulePersistSlice,
  parseSchedulePersistSlice,
  dropNonLearningHabits,
} from "@/lib/sync/schedulePersistSlice";
import { normalizeHabitTime } from "@/lib/habits";
import { markScheduleDirty } from "@/lib/sync/scheduleDirty";

interface Snapshot {
  events: ScheduleEvent[];
  habits: Habit[];
}

interface ScheduleState {
  events: ScheduleEvent[];
  habits: Habit[];
  deletedHabitIds: Record<string, string>;
  deletedEventIds: Record<string, string>;
  /** Undo history (not persisted). */
  past: Snapshot[];

  addEvent: (
    e: Omit<ScheduleEvent, "id" | "status"> & { status?: EventStatus }
  ) => string;
  updateEvent: (id: string, patch: Partial<ScheduleEvent>) => void;
  removeEvent: (id: string) => void;
  cycleStatus: (id: string) => void;
  unlockEvent: (id: string) => void;

  addHabit: (h: Omit<Habit, "id">) => void;
  addHabits: (habits: AIHabit[]) => number;
  setHabits: (habits: AIHabit[]) => number;
  removeHabit: (id: string) => void;
  updateHabit: (id: string, patch: Partial<Habit>) => void;
  unlockHabit: (id: string) => void;

  applyPlan: (aiEvents: AIEvent[], nowIso?: string) => { applied: number; droppedPast: number };
  undo: () => void;
  runProtectionCheck: () => number;
}

const nextStatus: Record<EventStatus, EventStatus> = {
  planned: "done",
  done: "skipped",
  skipped: "planned",
};

const snap = (s: Snapshot): Snapshot => ({ events: s.events, habits: s.habits });
const pushHistory = (s: ScheduleState) => [...s.past, snap(s)].slice(-30);

function habitFromAI(h: AIHabit): Habit {
  return {
    id: uid("habit"),
    title: h.title,
    weekdays: h.weekdays,
    time: normalizeHabitTime(h.time),
    duration: h.duration,
    category: h.category as EventCategory,
    lastModifiedAt: touchTimestamp(),
  };
}

function normalizeHabitPatch(patch: Partial<Habit>): Partial<Habit> {
  const next = { ...patch };
  if (typeof next.time === "string") next.time = normalizeHabitTime(next.time);
  if (Array.isArray(next.weekdays)) next.weekdays = [...next.weekdays].sort((a, b) => a - b);
  return next;
}

function stampEvent(
  e: Omit<ScheduleEvent, "id" | "status"> & { status?: EventStatus },
  id: string
): ScheduleEvent {
  const now = touchTimestamp();
  return {
    ...e,
    id,
    status: e.status ?? "planned",
    lastModifiedAt: now,
    locked: false,
  };
}

export const useScheduleStore = create<ScheduleState>()(
  persist(
    (set, get) => ({
      events: [],
      habits: [],
      deletedHabitIds: {},
      deletedEventIds: {},
      past: [],

      addEvent: (e) => {
        const id = uid("ev");
        set((s) => ({
          past: pushHistory(s),
          events: [...s.events, stampEvent(e, id)],
        }));
        return id;
      },

      updateEvent: (id, patch) =>
        set((s) => {
          const ev = s.events.find((x) => x.id === id);
          if (!ev) return s;
          if (isLocked(ev) && patch.locked !== false) return s;
          const rizeTouched =
            ev.meta?.rizeEntryId &&
            (patch.title !== undefined ||
              patch.start !== undefined ||
              patch.end !== undefined ||
              patch.category !== undefined ||
              patch.status !== undefined)
              ? true
              : ev.meta?.rizeTouched;
          const next = {
            ...ev,
            ...patch,
            lastModifiedAt: touchTimestamp(),
            meta: ev.meta
              ? { ...ev.meta, ...(rizeTouched ? { rizeTouched: true } : {}) }
              : ev.meta,
          };
          if (patch.locked === false) {
            next.locked = false;
            next.lockedAt = undefined;
          }
          return {
            past: pushHistory(s),
            events: s.events.map((x) => (x.id === id ? next : x)),
          };
        }),

      removeEvent: (id) =>
        set((s) => {
          const ev = s.events.find((x) => x.id === id);
          if (ev && isLocked(ev)) return s;
          return {
            past: pushHistory(s),
            events: s.events.filter((x) => x.id !== id),
            deletedEventIds: { ...s.deletedEventIds, [id]: touchTimestamp() },
          };
        }),

      cycleStatus: (id) =>
        set((s) => {
          const ev = s.events.find((x) => x.id === id);
          if (!ev || isLocked(ev)) return s;
          return {
            past: pushHistory(s),
            events: s.events.map((e) =>
              e.id === id
                ? { ...e, status: nextStatus[e.status], lastModifiedAt: touchTimestamp() }
                : e
            ),
          };
        }),

      unlockEvent: (id) =>
        set((s) => ({
          past: pushHistory(s),
          events: s.events.map((ev) =>
            ev.id === id
              ? { ...ev, locked: false, lockedAt: undefined, lastModifiedAt: touchTimestamp() }
              : ev
          ),
        })),

      addHabit: (h) => {
        set((s) => ({
          past: pushHistory(s),
          habits: [
            ...s.habits,
            {
              ...h,
              time: normalizeHabitTime(h.time),
              id: uid("habit"),
              lastModifiedAt: touchTimestamp(),
              locked: false,
            },
          ],
        }));
        markScheduleDirty();
      },

      addHabits: (aiHabits) => {
        const valid = aiHabits.filter((h) => h.title.trim() && h.weekdays.length > 0);
        set((s) => ({
          past: pushHistory(s),
          habits: [...s.habits, ...valid.map(habitFromAI)],
        }));
        return valid.length;
      },

      setHabits: (aiHabits) => {
        const valid = aiHabits.filter((h) => h.title.trim() && h.weekdays.length > 0);
        set((s) => {
          const locked = s.habits.filter(isLocked);
          const fresh = valid.map(habitFromAI);
          const merged = [
            ...locked,
            ...fresh.filter((f) => !locked.some((l) => l.id === f.id)),
          ];
          return { past: pushHistory(s), habits: merged };
        });
        return valid.length;
      },

      removeHabit: (id) => {
        const now = touchTimestamp();
        removeHabitsFromPermanentArchive([id]);
        set((s) => ({
          past: pushHistory(s),
          habits: s.habits.filter((x) => x.id !== id),
          deletedHabitIds: { ...s.deletedHabitIds, [id]: now },
        }));
        markScheduleDirty();
      },

      updateHabit: (id, patch) => {
        const normalized = normalizeHabitPatch(patch);
        set((s) => {
          const h = s.habits.find((x) => x.id === id);
          if (!h) return s;
          const next = {
            ...h,
            ...normalized,
            lastModifiedAt: touchTimestamp(),
            locked: false,
            lockedAt: undefined,
          };
          return {
            past: pushHistory(s),
            habits: s.habits.map((x) => (x.id === id ? next : x)),
          };
        });
        markScheduleDirty();
      },

      unlockHabit: (id) => {
        set((s) => ({
          past: pushHistory(s),
          habits: s.habits.map((h) =>
            h.id === id
              ? { ...h, locked: false, lockedAt: undefined, lastModifiedAt: touchTimestamp() }
              : h
          ),
        }));
        markScheduleDirty();
      },

      applyPlan: (aiEvents, nowIso) => {
        const today = todayKeyFromIso(nowIso ?? new Date().toISOString());
        const safe = aiEvents.filter((e) => eventDayKey(e.start) >= today);
        const droppedPast = aiEvents.length - safe.length;

        if (safe.length === 0) {
          return { applied: 0, droppedPast };
        }

        let applied = 0;
        set((s) => {
          const affectedDays = new Set(safe.map((e) => eventDayKey(e.start)));
          const preserved = s.events.filter((ev) => {
            const dk = eventDayKey(ev.start);
            if (dk < today) return true;
            if (isLocked(ev)) return true;
            if (affectedDays.has(dk) && ev.status === "planned") return false;
            return true;
          });
          const now = touchTimestamp();
          const fresh: ScheduleEvent[] = safe.map((e) => ({
            id: uid("ev"),
            title: e.title,
            category: e.category as EventCategory,
            start: e.start,
            end: e.end,
            status: "planned",
            priority: (e.priority as 1 | 2 | 3) ?? 2,
            energy: e.energy,
            notes: e.notes,
            meta: e.track ? { track: e.track } : undefined,
            lastModifiedAt: now,
            locked: false,
          }));
          applied = fresh.length;
          return { past: pushHistory(s), events: [...preserved, ...fresh] };
        });

        return { applied, droppedPast };
      },

      undo: () =>
        set((s) => {
          if (s.past.length === 0) return s;
          const prev = s.past[s.past.length - 1];
          // Restored items must outlive their tombstones, or the next sync drops them.
          const now = touchTimestamp();
          const revive = <T extends { id: string }>(items: T[], current: T[]) => {
            const have = new Set(current.map((x) => x.id));
            return items.map((x) => (have.has(x.id) ? x : { ...x, lastModifiedAt: now }));
          };
          return {
            events: revive(prev.events, s.events),
            habits: revive(prev.habits, s.habits),
            past: s.past.slice(0, -1),
          };
        }),

      runProtectionCheck: () => {
        const s = get();
        const evResult = applyAutoLock(s.events, (ev) => ev.start);
        const newlyLocked = evResult.newlyLocked.length;

        if (newlyLocked > 0) {
          writePermanentArchive({ scheduleEvents: evResult.newlyLocked });
        }

        if (evResult.items !== s.events) {
          set({ events: evResult.items });
        }

        return newlyLocked;
      },
    }),
    {
      name: "mdp-schedule",
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<SchedulePersistState> & {
          state?: Partial<SchedulePersistState>;
        };
        const state = p.state ?? p;
        const persistedSlice = parseSchedulePersistSlice(state);
        const merged = mergeSchedulePersistStates(
          { events: [], habits: [], deletedHabitIds: {}, deletedEventIds: {} },
          persistedSlice
        );
        return {
          ...current,
          events: merged.events,
          habits: merged.habits,
          deletedHabitIds: merged.deletedHabitIds ?? {},
          deletedEventIds: merged.deletedEventIds ?? {},
        };
      },
      version: 5,
      migrate: (persisted, fromVersion) => {
        let slice = migrateSchedulePersistSlice(persisted);
        if (fromVersion < 5) slice = dropNonLearningHabits(slice);
        return slice;
      },
      partialize: (s) => ({
        events: s.events,
        habits: s.habits,
        deletedHabitIds: s.deletedHabitIds,
        deletedEventIds: s.deletedEventIds,
      }),
    }
  )
);
