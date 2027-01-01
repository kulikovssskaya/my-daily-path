import { describe, expect, it } from "vitest";
import { pickEnglishVoice } from "@/lib/englishSpeech";

const v = (name: string, lang: string) => ({ name, lang });

describe("pickEnglishVoice", () => {
  it("prefers a natural American voice and never takes a non-English one", () => {
    const voices = [
      v("Microsoft Svetlana Natural", "ru-RU"),
      v("Microsoft David", "en-US"),
      v("Microsoft Sonia Natural", "en-GB"),
      v("Microsoft Aria Natural", "en_US"),
      v("Google US English", "en-US"),
    ];
    expect(pickEnglishVoice(voices)?.name).toBe("Microsoft Aria Natural");
    expect(pickEnglishVoice(voices.slice(0, 2))?.name).toBe("Microsoft David");
    expect(pickEnglishVoice([voices[0]!])).toBeUndefined();
  });
});
