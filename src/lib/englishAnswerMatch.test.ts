import { describe, expect, it } from "vitest";
import {
  matchesEnglishTerm,
  matchesTranslation,
} from "./englishAnswerMatch";

describe("englishAnswerMatch", () => {
  it("ignores case for English terms", () => {
    expect(matchesEnglishTerm("Roll Out", "roll out")).toBe(true);
  });

  it("accepts approximate Russian translation", () => {
    expect(matchesTranslation("внедрять", "внедрять, развернуть")).toBe(true);
    expect(matchesTranslation("развернуть", "внедрять, развернуть")).toBe(true);
  });

  it("accepts partial overlap", () => {
    expect(matchesTranslation("практический", "практический опыт")).toBe(true);
  });

  it("accepts close Russian synonyms (разложить ≈ разобрать)", () => {
    expect(matchesTranslation("разложить на части", "разобрать на части")).toBe(true);
    expect(matchesTranslation("разложить на части", "разобрать")).toBe(true);
  });

  it("does not accept the English term shown on the card as its translation", () => {
    expect(matchesTranslation("stakeholder", "заинтересованная сторона")).toBe(false);
    expect(matchesTranslation("заинтересованная", "заинтересованная сторона")).toBe(true);
  });
});
