import { describe, it, expect } from "vitest";
import { habitOccurrencesForDate, habitRecurringEvents, normalizeHabitTime } from "@/lib/habits";
import { eventEchoesHabitOnDay } from "@/lib/habitDedupe";
import type { Habit, ScheduleEvent } from "@/types";

describe("normalizeHabitTime", () => {
  it("pads single-digit hours", () => {
    expect(normalizeHabitTime("6:30")).toBe("06:30");
  });

  it("strips seconds", () => {
    expect(normalizeHabitTime("18:00:00")).toBe("18:00");
  });

  it("falls back for invalid input", () => {
    expect(normalizeHabitTime("")).toBe("18:00");
  });

  it("accepts single-digit minutes", () => {
    expect(normalizeHabitTime("19:0")).toBe("19:00");
  });
});

describe("sessions past midnight", () => {
  const late: Habit = {
    id: "habit_x1",
    title: "Python",
    weekdays: [5],
    time: "23:30",
    duration: 60,
    category: "learning",
  };
  const friday = new Date(2027, 0, 1);

  it("keeps the full length in the calendar", () => {
    expect(habitRecurringEvents([late], () => "#000")[0]?.endTime).toBe("24:30");
  });

  it("ends on the next day", () => {
    const [occ] = habitOccurrencesForDate([late], friday);
    expect(occ?.start).toBe("2027-01-01T23:30:00");
    expect(occ?.end).toBe("2027-01-02T00:30:00");
  });

  it("hides a planned echo of a habit but never a finished session", () => {
    const ev = {
      id: "e1",
      title: "Python",
      category: "learning",
      start: "2027-01-01T20:00:00",
      end: "2027-01-01T21:00:00",
      status: "planned",
      priority: 2,
    } as ScheduleEvent;
    expect(eventEchoesHabitOnDay(ev, [late])).toBe(true);
    expect(eventEchoesHabitOnDay({ ...ev, status: "done" }, [late])).toBe(false);
  });
});
