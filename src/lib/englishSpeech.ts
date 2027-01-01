type VoiceLike = Pick<SpeechSynthesisVoice, "name" | "lang">;

const langOf = (v: VoiceLike) => v.lang.replace("_", "-").toLowerCase();

/** Best English voice on the device: natural-sounding ones first, American before others. */
export function pickEnglishVoice<T extends VoiceLike>(voices: T[]): T | undefined {
  const score = (v: T) =>
    (/natural|neural|premium|enhanced|siri/i.test(v.name) ? 4 : 0) +
    (/google/i.test(v.name) ? 2 : 0) +
    (langOf(v) === "en-us" ? 1 : 0);
  return voices
    .filter((v) => langOf(v).startsWith("en"))
    .sort((a, b) => score(b) - score(a))[0];
}

export function speakEnglish(text: string, onEnd: () => void) {
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voice = pickEnglishVoice(synth.getVoices());
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? "en-US";
  // A little slower than normal speech, so every sound is heard.
  u.rate = 0.9;
  u.onend = onEnd;
  u.onerror = onEnd;
  synth.speak(u);
}
