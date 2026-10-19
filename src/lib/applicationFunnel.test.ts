import { describe, expect, it } from "vitest";
import type { JobApplication } from "@/types";
import { computeApplicationFunnel, weekStart } from "./applicationFunnel";

const NOW = new Date("2026-10-19T08:00:00Z");

function app(
  id: string,
  status: JobApplication["status"],
  appliedAt: string,
  extra: Partial<JobApplication> = {}
): JobApplication {
  return { id, company: "C", role: "R", status, appliedAt, ...extra };
}

describe("computeApplicationFunnel", () => {
  it("считает приглашения, отказы, ожидание и тишину", () => {
    const f = computeApplicationFunnel(
      [
        app("1", "interview", "2026-10-16", { source: "hh.ru", resumeLabel: "AI-аналитик" }),
        app("2", "rejected", "2026-10-10", { source: "hh.ru", resumeLabel: "AI-аналитик" }),
        app("3", "applied", "2026-10-15", { source: "hh.ru", resumeLabel: "Аналитик данных" }),
        app("4", "applied", "2026-09-20", { source: "telegram" }),
        app("5", "ignored", "2026-10-18", { source: "linkedin" }),
        app("6", "saved", "2026-10-18"),
      ],
      NOW
    );
    expect(f.total.sent).toBe(5);
    expect(f.total.invited).toBe(1);
    expect(f.total.rejected).toBe(1);
    expect(f.total.waiting).toBe(1);
    expect(f.total.noAnswer).toBe(2);
    expect(f.total.inviteRate).toBeCloseTo(20);
    expect(f.byChannel.map((r) => r.key)).toEqual(["hh", "telegram", "linkedin"]);
    expect(f.byResume[0]).toMatchObject({ key: "AI-аналитик", sent: 2, invited: 1 });
    expect(f.invitations.map((a) => a.id)).toEqual(["1"]);
    expect(f.firstDate).toBe("2026-09-20");
  });

  it("раскладывает отклики по неделям с понедельника", () => {
    expect(weekStart("2026-10-19")).toBe("2026-10-19");
    expect(weekStart("2026-10-18")).toBe("2026-10-12");
    const f = computeApplicationFunnel(
      [app("1", "applied", "2026-10-13"), app("2", "interview", "2026-10-18")],
      NOW
    );
    const w = f.weeks.find((x) => x.key === "2026-10-12");
    expect(w).toMatchObject({ sent: 2, invited: 1 });
    expect(f.weeks).toHaveLength(8);
  });
});
