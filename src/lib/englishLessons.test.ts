import { describe, expect, it } from "vitest";
import {
  ENGLISH_SITUATIONS,
  ENGLISH_VIDEOS,
  lessonStreak,
  nextLessonType,
  parseYouTubeId,
  pickNext,
  warmupWords,
} from "@/lib/englishLessons";
import { mergeEnglishPersistBlobs } from "@/lib/sync/englishBlobMerge";
import type { EnglishVocabWord, EnglishWordSRS } from "@/types";

const at = (day: number) => ({ completedAt: `2027-01-0${day}T10:00:00.000Z` });

describe("lesson order", () => {
  it("goes words, video, words, talk, words", () => {
    expect(nextLessonType([], [])).toBe("words");
    expect(nextLessonType([at(1)], [])).toBe("video");
    const video = { type: "video" as const, ...at(2) };
    expect(nextLessonType([at(1)], [video])).toBe("words");
    expect(nextLessonType([at(1), at(3)], [video])).toBe("talk");
    const talk = { type: "talk" as const, ...at(4) };
    expect(nextLessonType([at(1), at(3)], [video, talk])).toBe("words");
    expect(nextLessonType([at(1), at(3), at(5)], [video, talk])).toBe("video");
  });
});

describe("pickNext", () => {
  const items = [{ id: "a" }, { id: "b" }, { id: "c" }];
  it("takes new items first, then the oldest", () => {
    expect(pickNext(items, [{ ref: "a", ...at(1) }]).id).toBe("b");
    expect(
      pickNext(items, [{ ref: "a", ...at(3) }, { ref: "b", ...at(1) }, { ref: "c", ...at(2) }]).id
    ).toBe("b");
    expect(pickNext(items, [], ["a", "b"]).id).toBe("c");
  });
  it("has unique ids", () => {
    for (const list of [ENGLISH_VIDEOS, ENGLISH_SITUATIONS]) {
      expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
    }
    for (const v of ENGLISH_VIDEOS) expect(v.id).toMatch(/^[\w-]{11}$/);
  });
});

describe("parseYouTubeId", () => {
  it.each([
    "https://www.youtube.com/watch?v=NHopJHSlVo4",
    "https://www.youtube.com/watch?app=desktop&v=NHopJHSlVo4&t=10s",
    "https://youtu.be/NHopJHSlVo4?si=x",
    "youtube.com/shorts/NHopJHSlVo4",
    "https://m.youtube.com/watch?v=NHopJHSlVo4",
  ])("reads %s", (url) => expect(parseYouTubeId(url)).toBe("NHopJHSlVo4"));
  it.each(["", "hello", "https://vimeo.com/123", "https://evil.com/?u=youtube.com/watch?v=NHopJHSlVo4"])(
    "rejects %s",
    (url) => expect(parseYouTubeId(url)).toBeNull()
  );
});

describe("lessonStreak", () => {
  const now = new Date(2027, 0, 5, 12);
  it("counts days up to today or yesterday", () => {
    expect(lessonStreak(["2027-01-05", "2027-01-04", "2027-01-04", "2027-01-02"], now)).toBe(2);
    expect(lessonStreak(["2027-01-04", "2027-01-03"], now)).toBe(2);
    expect(lessonStreak(["2027-01-02"], now)).toBe(0);
  });
});

describe("warmupWords", () => {
  const now = new Date(2027, 0, 5, 12);
  const word = (id: string) => ({ id, term: id }) as EnglishVocabWord;
  const srs = (id: string, over: Partial<EnglishWordSRS> = {}) =>
    ({ wordId: id, term: id, nextReviewAt: "2027-01-01T00:00:00.000Z", ...over }) as EnglishWordSRS;
  const ids = ["a", "b", "c", "d", "e", "f"];
  const all = Object.fromEntries(ids.map((id) => [id, srs(id)]));

  it("gives five due words a day", () => {
    expect(warmupWords(ids.map(word), all, now)).toHaveLength(5);
    const later = { nextReviewAt: "2027-02-01T00:00:00.000Z", lastReviewedAt: now.toISOString() };
    const done = { ...all, a: srs("a", later), b: srs("b", later) };
    expect(warmupWords(ids.map(word), done, now)).toHaveLength(3);
  });
});

describe("everyday words come first", () => {
  it("in the warm-up", () => {
    const now = new Date(2027, 0, 5, 12);
    const w = (id: string, category: string) => ({ id, term: id, category }) as EnglishVocabWord;
    const r = (id: string, day: number) =>
      ({ wordId: id, term: id, nextReviewAt: `2027-01-0${day}T00:00:00.000Z` }) as EnglishWordSRS;
    const words = warmupWords(
      [w("api", "it"), w("kettle", "everyday"), w("put off", "phrasal")],
      { api: r("api", 1), kettle: r("kettle", 3), "put off": r("put off", 2) },
      now
    );
    expect(words.map((x) => x.id)).toEqual(["put off", "kettle", "api"]);
  });
});

describe("activities sync", () => {
  it("keeps lessons from both devices", () => {
    const blob = (id: string, day: number) =>
      JSON.stringify({
        state: {
          vocabulary: [],
          history: [],
          srs: {},
          activities: [{ id, type: "talk", ref: id, title: id, dateKey: `2027-01-0${day}`, ...at(day) }],
        },
        version: 7,
      });
    const merged = JSON.parse(mergeEnglishPersistBlobs(blob("x", 1), blob("y", 2)));
    expect(merged.state.activities.map((a: { id: string }) => a.id)).toEqual(["y", "x"]);
  });
});
