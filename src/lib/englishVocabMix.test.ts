import { describe, expect, it } from "vitest";
import {
  categoryMixTargets,
  collectKnownTerms,
  finalizeVocabDrop,
  isEverydayCategory,
  isTechCategory,
  normalizeEnglishTerm,
} from "./englishVocabMix";
import {
  getFallbackEverydayPack,
  getFallbackTechPack,
} from "./englishConstants";

describe("englishVocabMix", () => {
  it("targets 13 everyday + 7 tech for a pool of 20", () => {
    expect(categoryMixTargets(20)).toEqual({ everydayTarget: 13, techTarget: 7 });
    expect(categoryMixTargets(30)).toEqual({ everydayTarget: 19, techTarget: 11 });
  });

  it("normalizes terms for known-word matching", () => {
    expect(normalizeEnglishTerm("  To Figure Out! ")).toBe("figure out");
  });

  it("does not return the same fallback drop every time", () => {
    const run = () =>
      finalizeVocabDrop([], 20, [], getFallbackEverydayPack(), getFallbackTechPack())
        .map((w) => w.term)
        .sort()
        .join("|");
    const drops = new Set(Array.from({ length: 5 }, run));
    expect(drops.size).toBeGreaterThan(1);
  });

  it("filters known terms and keeps the everyday/tech mix", () => {
    const words = finalizeVocabDrop(
      [
        {
          term: "deploy",
          translationRu: "развернуть",
          definition: "release software",
          example: "Deploy after tests.",
          category: "it",
          difficulty: "B1+",
        },
      ],
      6,
      ["deploy", "make sense"],
      getFallbackEverydayPack(),
      getFallbackTechPack()
    );

    expect(words).toHaveLength(6);
    expect(words.some((w) => w.term.toLowerCase() === "deploy")).toBe(false);
    expect(words.some((w) => w.term.toLowerCase() === "make sense")).toBe(false);

    const everyday = words.filter((w) => isEverydayCategory(w.category)).length;
    const tech = words.filter((w) => isTechCategory(w.category)).length;
    expect(everyday).toBe(4);
    expect(tech).toBe(2);
  });

  it("pads to full pool with 13/7 when AI returns only everyday words", () => {
    const words = finalizeVocabDrop(
      [
        {
          term: "hang out",
          translationRu: "тусоваться",
          definition: "spend time",
          example: "We hang out often.",
          category: "phrasal",
          difficulty: "B1",
        },
        {
          term: "day off",
          translationRu: "выходной",
          definition: "no work day",
          example: "I need a day off.",
          category: "everyday",
          difficulty: "B1",
        },
      ],
      20,
      [],
      getFallbackEverydayPack(),
      getFallbackTechPack()
    );

    expect(words).toHaveLength(20);
    expect(words.filter((w) => isEverydayCategory(w.category))).toHaveLength(13);
    expect(words.filter((w) => isTechCategory(w.category))).toHaveLength(7);
  });

  it("collects known terms from vocabulary and history", () => {
    const terms = collectKnownTerms(
      [
        { id: "w1", term: "deploy" },
        { id: "w2", term: "commute" },
      ],
      [{ wordIds: ["w2", "missing"] }]
    );
    expect(terms).toEqual(expect.arrayContaining(["deploy", "commute"]));
  });
});
