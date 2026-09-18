import { describe, expect, it } from "vitest";
import { normalizeJobUrl, sameJobUrl } from "@/lib/jobUrl";
import {
  dedupeApplicationsByUrl,
  mergeApplicationsByUrl,
} from "@/lib/jobDedupe";
import type { JobApplication } from "@/types";

function app(partial: Partial<JobApplication> & Pick<JobApplication, "id">): JobApplication {
  return {
    company: "Co",
    role: "Role",
    status: "applied",
    createdAt: "2026-09-16T10:00:00.000Z",
    updatedAt: "2026-09-16T10:00:00.000Z",
    ...partial,
  };
}

describe("normalizeJobUrl", () => {
  it("strips tracking params and trailing slash", () => {
    expect(
      normalizeJobUrl("https://www.hh.ru/vacancy/12345/?utm_source=tg&ref=bot")
    ).toBe("https://hh.ru/vacancy/12345");
  });

  it("matches habr variants", () => {
    expect(
      sameJobUrl(
        "https://career.habr.com/vacancies/1000123456/",
        "https://career.habr.com/vacancies/1000123456?utm_campaign=x"
      )
    ).toBe(true);
  });
});

describe("dedupeApplicationsByUrl", () => {
  it("collapses manual + bot copies of the same link", () => {
    const out = dedupeApplicationsByUrl([
      app({
        id: "app-manual",
        url: "https://career.habr.com/vacancies/100/",
        role: "Data Scientist",
        company: "Top Selection",
      }),
      app({
        id: "search-job-42",
        url: "https://career.habr.com/vacancies/100?utm_source=bot",
        role: "Data Scientist",
        company: "Top Selection",
        coverLetter: "Здравствуйте",
        notes: "[A 80/100]",
      }),
    ]);
    expect(out).toHaveLength(1);
    expect(out[0].id).toBe("search-job-42");
    expect(out[0].coverLetter).toBe("Здравствуйте");
    expect(out[0].role).toBe("Data Scientist");
  });
});

describe("mergeApplicationsByUrl", () => {
  it("updates existing manual entry when bot syncs same URL", () => {
    const local = [
      app({
        id: "app-1",
        url: "https://hh.ru/vacancy/99",
        role: "ML Engineer",
      }),
    ];
    const incoming = [
      app({
        id: "search-job-9",
        url: "https://www.hh.ru/vacancy/99/?utm_source=tg",
        role: "ML Engineer",
        coverLetter: "Hi",
      }),
    ];
    const out = mergeApplicationsByUrl(local, incoming);
    expect(out).toHaveLength(1);
    expect(out[0].id).toBe("search-job-9");
    expect(out[0].coverLetter).toBe("Hi");
  });
});
