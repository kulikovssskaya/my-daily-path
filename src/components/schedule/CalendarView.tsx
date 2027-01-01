"use client";

import * as React from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import listPlugin from "@fullcalendar/list";
import interactionPlugin from "@fullcalendar/interaction";
import { useScheduleStore } from "@/stores/scheduleStore";
import { CATEGORY_META, CATEGORY_OPTIONS } from "@/lib/categories";
import { habitRecurringEvents } from "@/lib/habits";
import { eventEchoesHabitOnDay } from "@/lib/habitDedupe";
import { cn, toNaiveISO } from "@/lib/utils";
import type { EventCategory, EventStatus, ScheduleEvent } from "@/types";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Lock, LockOpen, Repeat, Trash2, X } from "lucide-react";
import { HabitEditor } from "@/components/schedule/HabitEditor";
import { LearningHabitsPanelBody } from "@/components/schedule/LearningHabitsPanel";
import { TimeField } from "@/components/schedule/ScheduleFields";

const STATUS_LABEL: Record<EventStatus, string> = {
  planned: "Planned",
  done: "Done",
  skipped: "Skipped",
};

/** Recurring events carry the id "habit_<habit id>"; the habit id itself contains "_". */
function parseHabitId(fcEventId: string): string | null {
  return fcEventId.startsWith("habit_") ? fcEventId.slice("habit_".length) : null;
}

const FIRST_HOUR = 9;
/** The day runs to 04:00, so late sessions stay on the day they began. */
const LAST_HOUR = 28;

const startHour = (hhmm: string) => parseInt(hhmm.slice(0, 2), 10);

const sameMonth = (a: Date, b: Date) =>
  a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();

/** "28 Dec – 3 Jan 2027", "January 2027" or "Friday, 1 January". */
function rangeTitle(start: Date, endExclusive: Date, viewType: string): string {
  const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-GB", o);
  if (viewType === "dayGridMonth") return fmt(start, { month: "long", year: "numeric" });
  const last = new Date(endExclusive);
  last.setDate(last.getDate() - 1);
  if (viewType === "timeGridDay")
    return fmt(start, { weekday: "long", day: "numeric", month: "long" });
  const from = sameMonth(start, last)
    ? String(start.getDate())
    : fmt(start, { day: "numeric", month: "short" });
  return `${from} – ${fmt(last, { day: "numeric", month: "short", year: "numeric" })}`;
}

const VIEWS = [
  { id: "timeGridDay", label: "Day" },
  { id: "timeGridWeek", label: "Week" },
  { id: "dayGridMonth", label: "Month" },
  { id: "listWeek", label: "List" },
] as const;

function QuickAddEventModal({
  start,
  end,
  onClose,
}: {
  start: Date;
  end: Date;
  onClose: () => void;
}) {
  const addEvent = useScheduleStore((s) => s.addEvent);
  const [title, setTitle] = React.useState("");

  const save = () => {
    const t = title.trim();
    if (!t) return;
    addEvent({
      title: t,
      category: "learning",
      start: toNaiveISO(start),
      end: toNaiveISO(end),
      // A slot in the future is a plan; only past sessions count as done.
      status: start.getTime() > Date.now() ? "planned" : "done",
      priority: 2,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md space-y-4 rounded-xl border bg-background p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Add session</h3>
          <Button variant="ghost" size="icon" className="size-8" onClick={onClose}>
            <X className="size-4" />
          </Button>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground">Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
            }}
            autoFocus
            placeholder="Python, pandas practice"
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={!title.trim()}>
            Add
          </Button>
        </div>
      </div>
    </div>
  );
}

function EditModal({
  event,
  onClose,
}: {
  event: ScheduleEvent;
  onClose: () => void;
}) {
  const { updateEvent, removeEvent, unlockEvent } = useScheduleStore();
  const locked = Boolean(event.locked);
  const timeOf = (iso: string) => iso.slice(11, 16);
  const withTime = (iso: string, hhmm: string) => `${iso.slice(0, 10)}T${hhmm}:00`;

  const [title, setTitle] = React.useState(event.title);
  const [startTime, setStartTime] = React.useState(timeOf(event.start));
  const [endTime, setEndTime] = React.useState(timeOf(event.end));
  const [category, setCategory] = React.useState(event.category);
  const [status, setStatus] = React.useState(event.status);

  const save = () => {
    // An end before the start means the session ran past midnight.
    const endDay = new Date(`${event.start.slice(0, 10)}T00:00:00`);
    if (endTime < startTime) endDay.setDate(endDay.getDate() + 1);
    const endIso = withTime(toNaiveISO(endDay), endTime);
    updateEvent(event.id, {
      title: title.trim(),
      start: withTime(event.start, startTime),
      end: endIso,
      category,
      status,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md space-y-4 rounded-xl border bg-background p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Edit event</h3>
          <Button variant="ghost" size="icon" className="size-8" onClick={onClose}>
            <X className="size-4" />
          </Button>
        </div>

        {locked && (
          <p className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
            <Lock className="size-3.5 shrink-0" />
            Locked — unlock to edit or delete.
          </p>
        )}

        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground">Title</label>
          <input
            value={title}
            disabled={locked}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs text-muted-foreground">Time</label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">Start</span>
              <TimeField value={startTime} onChange={setStartTime} disabled={locked} />
            </div>
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">End</span>
              <TimeField value={endTime} onChange={setEndTime} disabled={locked} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground">Category</label>
            <select
              disabled={locked}
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategory)}
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm disabled:opacity-60"
            >
              {CATEGORY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground">Status</label>
            <select
              disabled={locked}
              value={status}
              onChange={(e) => setStatus(e.target.value as EventStatus)}
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm disabled:opacity-60"
            >
              {(Object.keys(STATUS_LABEL) as EventStatus[]).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {event.notes ? (
          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground">Notes</label>
            <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-lg border bg-muted/30 px-3 py-2 text-xs leading-relaxed">
              {event.notes}
            </pre>
          </div>
        ) : null}

        <div className="flex justify-between pt-1">
          {locked ? (
            <Button variant="outline" onClick={() => unlockEvent(event.id)}>
              Unlock
            </Button>
          ) : (
            <Button
              variant="ghost"
              className="text-destructive"
              onClick={() => {
                removeEvent(event.id);
                onClose();
              }}
            >
              <Trash2 className="size-4" />
              Delete
            </Button>
          )}
          <Button onClick={save} disabled={locked || !title.trim() || startTime === endTime}>
            Save
          </Button>
        </div>
      </div>
    </div>
  );
}

function HabitEditModal({
  habitId,
  onClose,
}: {
  habitId: string;
  onClose: () => void;
}) {
  const habit = useScheduleStore((s) => s.habits.find((h) => h.id === habitId));
  const updateHabit = useScheduleStore((s) => s.updateHabit);
  const removeHabit = useScheduleStore((s) => s.removeHabit);
  const unlockHabit = useScheduleStore((s) => s.unlockHabit);

  if (!habit) return null;
  const locked = Boolean(habit.locked);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg space-y-4 rounded-xl border bg-background p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Edit learning session</h3>
          <Button variant="ghost" size="icon" className="size-8" onClick={onClose}>
            <X className="size-4" />
          </Button>
        </div>

        {locked && (
          <p className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
            <Lock className="size-3.5 shrink-0" />
            Locked — unlock to edit.
            <Button size="sm" variant="outline" className="ml-auto h-7" onClick={() => unlockHabit(habit.id)}>
              <LockOpen className="size-3.5" />
              Unlock
            </Button>
          </p>
        )}

        <HabitEditor
          key={habit.id}
          habit={habit}
          learningOnly
          onSave={(patch) => {
            updateHabit(habit.id, { ...patch, category: "learning" });
            onClose();
          }}
          onCancel={onClose}
        />

        {!locked && (
          <Button
            variant="ghost"
            className="text-destructive"
            onClick={() => {
              removeHabit(habit.id);
              onClose();
            }}
          >
            <Trash2 className="size-4" />
            Delete habit
          </Button>
        )}
        {locked && (
          <Button
            variant="ghost"
            className="text-destructive"
            onClick={() => {
              removeHabit(habit.id);
              onClose();
            }}
          >
            <Trash2 className="size-4" />
            Delete anyway
          </Button>
        )}
      </div>
    </div>
  );
}

export function CalendarView() {
  const events = useScheduleStore((s) => s.events);
  const habits = useScheduleStore((s) => s.habits);
  const updateEvent = useScheduleStore((s) => s.updateEvent);
  const calendarRef = React.useRef<FullCalendar>(null);
  const [view, setView] = React.useState({ type: "timeGridWeek", title: "" });
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editingHabitId, setEditingHabitId] = React.useState<string | null>(null);
  const [showRecurring, setShowRecurring] = React.useState(false);
  const [quickAdd, setQuickAdd] = React.useState<{ start: Date; end: Date } | null>(null);

  const boxRef = React.useRef<HTMLDivElement>(null);
  // The sidebar and the timer change the width without a window resize.
  React.useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const ro = new ResizeObserver(() => calendarRef.current?.getApi().updateSize());
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  const fcEvents = React.useMemo(() => {
    const paint = (hex: string) => ({ backgroundColor: `${hex}2e`, borderColor: hex });
    const own = events
      .filter((e) => !eventEchoesHabitOnDay(e, habits))
      .map((e) => ({
        id: e.id,
        title: e.title,
        start: e.start,
        end: e.end,
        editable: !e.locked,
        ...paint((CATEGORY_META[e.category] ?? CATEGORY_META.other).hex),
        classNames: e.status === "done" ? ["mdp-done"] : [],
      }));
    const recurring = habitRecurringEvents(
      habits,
      (cat) => (CATEGORY_META[cat] ?? CATEGORY_META.habit).hex
    ).map((h) => ({ ...h, ...paint(h.borderColor) }));
    return [...own, ...recurring];
  }, [events, habits]);

  // The grid starts at 9:00, earlier only if something is scheduled between 4:00 and 9:00.
  const firstHour = React.useMemo(() => {
    const hours = [
      ...events.map((e) => startHour(e.start.slice(11, 16))),
      ...habits.map((h) => startHour(h.time)),
    ].filter((h) => h >= LAST_HOUR - 24 && h < FIRST_HOUR);
    return Math.min(FIRST_HOUR, ...hours);
  }, [events, habits]);

  const api = () => calendarRef.current?.getApi();

  const onMove = (info: {
    event: { id: string; start: Date | null; end: Date | null };
    oldEvent: { start: Date | null; end: Date | null };
    revert: () => void;
  }) => {
    const { event, oldEvent } = info;
    if (!event.start) return info.revert();
    const length =
      oldEvent.start && oldEvent.end
        ? oldEvent.end.getTime() - oldEvent.start.getTime()
        : 3_600_000;
    updateEvent(event.id, {
      start: toNaiveISO(event.start),
      end: toNaiveISO(event.end ?? new Date(event.start.getTime() + length)),
    });
  };

  const onSelect = (info: { start: Date; end: Date; allDay: boolean }) => {
    let { start, end } = info;
    if (info.allDay) {
      // A day picked in the month view has no time: offer one evening hour, not 24.
      start = new Date(start);
      start.setHours(18, 0, 0, 0);
      end = new Date(start.getTime() + 3_600_000);
    }
    setQuickAdd({ start, end });
    api()?.unselect();
  };

  const onEventClick = (info: { event: { id: string } }) => {
    const habitId = parseHabitId(info.event.id);
    if (habitId) setEditingHabitId(habitId);
    else setEditingId(info.event.id);
  };

  const dayHeader = (arg: { date: Date; view: { type: string } }) => {
    const weekday = arg.date.toLocaleDateString("en-GB", { weekday: "short" });
    return arg.view.type === "dayGridMonth" ? weekday : `${weekday} ${arg.date.getDate()}`;
  };

  const editing = events.find((e) => e.id === editingId) ?? null;

  return (
    <div className="flex h-full flex-col px-2 pb-2 pt-2 sm:px-5 sm:pb-4 sm:pt-4">
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-2 px-1">
        <h1 className="mr-auto text-xl font-semibold tracking-tight sm:text-2xl">{view.title}</h1>
        <Button size="sm" variant="ghost" onClick={() => setShowRecurring(true)}>
          <Repeat />
          Recurring
        </Button>
        <div className="flex items-center">
          <Button
            size="icon"
            variant="ghost"
            className="size-8"
            aria-label="Previous"
            onClick={() => api()?.prev()}
          >
            <ChevronLeft />
          </Button>
          <Button size="sm" variant="ghost" onClick={() => api()?.today()}>
            Today
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="size-8"
            aria-label="Next"
            onClick={() => api()?.next()}
          >
            <ChevronRight />
          </Button>
        </div>
        <div className="flex rounded-xl bg-muted p-1">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={view.type === v.id}
              onClick={() => api()?.changeView(v.id)}
              className={cn(
                "rounded-lg px-3 py-1 text-xs font-medium",
                view.type === v.id ? "bg-background text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      <div ref={boxRef} className="mdp-calendar min-h-0 flex-1">
        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
          initialView={window.innerWidth < 640 ? "timeGridDay" : "timeGridWeek"}
          headerToolbar={false}
          datesSet={({ view: v }) =>
            setView({ type: v.type, title: rangeTitle(v.currentStart, v.currentEnd, v.type) })
          }
          firstDay={1}
          nowIndicator
          height="100%"
          expandRows
          dayMaxEvents
          nextDayThreshold="04:00:00"
          slotMinTime={`${String(firstHour).padStart(2, "0")}:00:00`}
          slotMaxTime={`${LAST_HOUR}:00:00`}
          slotDuration="01:00:00"
          snapDuration="00:15:00"
          slotLabelFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
          eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
          dayHeaderContent={dayHeader}
          allDaySlot={false}
          editable
          selectable
          selectMirror
          events={fcEvents}
          eventDrop={onMove}
          eventResize={onMove}
          select={onSelect}
          eventClick={onEventClick}
        />
      </div>

      {editing && <EditModal key={editing.id} event={editing} onClose={() => setEditingId(null)} />}
      {editingHabitId && (
        <HabitEditModal habitId={editingHabitId} onClose={() => setEditingHabitId(null)} />
      )}
      {quickAdd && (
        <QuickAddEventModal start={quickAdd.start} end={quickAdd.end} onClose={() => setQuickAdd(null)} />
      )}
      {showRecurring && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowRecurring(false)} />
          <div className="relative z-10 max-h-[85svh] w-full max-w-lg overflow-y-auto rounded-2xl border bg-background p-5 shadow-xl scrollbar-thin">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-semibold">Recurring sessions</h3>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label="Close"
                onClick={() => setShowRecurring(false)}
              >
                <X />
              </Button>
            </div>
            <LearningHabitsPanelBody />
          </div>
        </div>
      )}
    </div>
  );
}
