import type {
  EnglishActivity,
  EnglishDayRecord,
  EnglishLessonType,
  EnglishVocabWord,
  EnglishWordSRS,
} from "@/types";
import { isDueForReview, todayDateKey } from "@/lib/englishSrs";
import { isTechCategory } from "@/lib/englishVocabMix";

export interface EnglishVideo {
  id: string;
  title: string;
  channel: string;
  minutes: number;
}

/** Short videos with English subtitles that allow embedding (checked 2027-01-01). */
export const ENGLISH_VIDEOS: EnglishVideo[] = [
  { id: "JgB6-RWnV9M", minutes: 5, channel: "BBC Learning English", title: "Talking about travel" },
  { id: "4C4wlOAscvY", minutes: 6, channel: "BBC Learning English", title: "Talking about food" },
  { id: "NHopJHSlVo4", minutes: 4, channel: "TED", title: "Keep your goals to yourself" },
  { id: "HRjIzEmaKVs", minutes: 3, channel: "BBC Learning English", title: "What does \"small talk\" mean?" },
  { id: "bqTTG8yRjYo", minutes: 5, channel: "SBS Learn English", title: "Let's learn English in a coffee shop" },
  { id: "iNyUmbmQQZg", minutes: 5, channel: "TED-Ed", title: "Is it normal to talk to yourself?" },
  { id: "kf0yY5ZBz6A", minutes: 5, channel: "Easy English", title: "If you won the lottery" },
  { id: "bGxdYW_6rjQ", minutes: 6, channel: "BBC Learning English", title: "Pros and cons of living in a city" },
  { id: "cm8l5fiZYvc", minutes: 3, channel: "Great Big Story", title: "Trying a $321 bowl of soup" },
  { id: "S_1KB4PbGh0", minutes: 3, channel: "BBC Learning English", title: "Digital detox" },
  { id: "4c_xYLwOx-g", minutes: 5, channel: "TED", title: "3 rules for better work-life balance" },
  { id: "Fxi4uYmCrPo", minutes: 6, channel: "BBC Learning English", title: "Talking about public transport" },
  { id: "wr6fQ4KpbRM", minutes: 5, channel: "TED-Ed", title: "Why is it so hard to break a bad habit?" },
  { id: "OlyYE6USuO0", minutes: 6, channel: "Easy English", title: "Talking about the future" },
  { id: "Y681hXWwhQY", minutes: 6, channel: "BBC Learning English", title: "The benefits of doing nothing" },
  { id: "9gu0v2ITeYU", minutes: 3, channel: "Great Big Story", title: "The real New Yorker's sandwich" },
  { id: "x72gP4HrU58", minutes: 6, channel: "BBC Learning English", title: "Talking about family" },
  { id: "0YNeyBANrTI", minutes: 3, channel: "TED", title: "Forget multitasking, try monotasking" },
  { id: "LLI4JWe7yGg", minutes: 3, channel: "BBC Learning English", title: "A wake-up call" },
  { id: "0W6PymVdXVw", minutes: 6, channel: "BBC Learning English", title: "I enjoy flying, but airports are stressful" },
  { id: "kOVdiDUlNsg", minutes: 5, channel: "TED-Ed", title: "How some friendships last and others don't" },
  { id: "rCIs5x0SGTY", minutes: 6, channel: "BBC Learning English", title: "How do you feel when someone says \"no\"?" },
  { id: "zZNO2OQttYw", minutes: 5, channel: "Easy English", title: "The meaning of life" },
  { id: "1qmF_znXxrE", minutes: 4, channel: "TED", title: "The pursuit of happiness requires free time" },
  { id: "TL61VKkme14", minutes: 6, channel: "BBC Learning English", title: "Talking about meetings" },
  { id: "FWTNMzK9vG4", minutes: 6, channel: "TED-Ed", title: "Why you procrastinate even when it feels bad" },
  { id: "tzaYt9N6J2I", minutes: 3, channel: "BBC Learning English", title: "The best of both worlds" },
  { id: "pjFlVc-EDzc", minutes: 7, channel: "BBC Learning English", title: "What to eat for a better night's sleep" },
  { id: "Y6bbMQXQ180", minutes: 4, channel: "TED", title: "Secrets of success in 8 words" },
  { id: "OfIH0_1qyX4", minutes: 2, channel: "BBC Learning English", title: "How to say \"it beats me\"" },
  { id: "eEWa7cpiyD8", minutes: 5, channel: "TED-Ed", title: "Do you really need 10,000 steps a day?" },
  { id: "QdE63sYqwd8", minutes: 6, channel: "BBC Learning English", title: "Why are we all so stressed?" },
];

export interface EnglishSituation {
  id: string;
  text: string;
  /** Who the AI plays. */
  role: string;
}

export const ENGLISH_SITUATIONS: EnglishSituation[] = [
  { id: "flight-delayed", text: "Your flight is delayed by five hours. Talk to the airline agent.", role: "an airline agent at the airport desk" },
  { id: "doctor-cold", text: "You have had a sore throat for three days. Explain it to the doctor.", role: "a friendly doctor" },
  { id: "cafe-wrong-order", text: "The cafe brought you the wrong order. Sort it out.", role: "a waiter in a cafe" },
  { id: "weekend-plans", text: "A friend asks what you are doing this weekend.", role: "a close friend" },
  { id: "flat-viewing", text: "You are looking at a flat to rent. Ask about it.", role: "a landlord showing a flat" },
  { id: "new-neighbour", text: "You meet your new neighbour in the lift.", role: "a new neighbour" },
  { id: "clothes-return", text: "You want to return a jacket that does not fit.", role: "a shop assistant" },
  { id: "taxi-chat", text: "The taxi driver asks where you are from and how you like the city.", role: "a chatty taxi driver" },
  { id: "film-opinion", text: "A friend asks about the last film or series you watched.", role: "a close friend" },
  { id: "hotel-noise", text: "Your hotel room is noisy and you cannot sleep.", role: "a hotel receptionist" },
  { id: "party-guest", text: "You are at a party and someone you do not know starts talking to you.", role: "a guest at a party" },
  { id: "internet-down", text: "Your internet has not worked since yesterday. Call support.", role: "a support agent of an internet provider" },
  { id: "restaurant-booking", text: "Call a restaurant and book a table for a birthday.", role: "a restaurant host on the phone" },
  { id: "late-friend", text: "You are running late to meet a friend. Explain what happened.", role: "a friend who is waiting" },
  { id: "gym-first-day", text: "It is your first day at the gym. Ask the trainer for help.", role: "a gym trainer" },
  { id: "about-work", text: "Someone asks what you do for a living. Explain it simply.", role: "a curious person with no tech background" },
  { id: "lost-bag", text: "Your bag did not arrive. Describe it at the airport desk.", role: "a lost luggage clerk" },
  { id: "cook-together", text: "A friend asks how to cook your favourite dish.", role: "a friend who cannot cook" },
  { id: "pharmacy", text: "You need something for a headache. Talk to the pharmacist.", role: "a pharmacist" },
  { id: "say-no", text: "A friend asks you to help them move on your only day off. Say no politely.", role: "a friend asking for a favour" },
  { id: "trip-story", text: "Tell a friend about your best trip.", role: "a friend who loves travelling" },
  { id: "market-bargain", text: "You want to buy fruit at the market for a better price.", role: "a market seller" },
  { id: "apology", text: "You forgot a friend's birthday. Apologise.", role: "a slightly hurt friend" },
  { id: "study-buddy", text: "Someone asks why you are learning English and how.", role: "another English learner" },
  { id: "repair", text: "The washing machine is leaking. Call your landlord.", role: "a landlord on the phone" },
  { id: "visa-office", text: "You are missing a document at the visa office.", role: "an officer at a visa centre" },
  { id: "childhood", text: "A friend asks what you were like as a child.", role: "a close friend" },
  { id: "bank-card", text: "Your card was declined. Call the bank.", role: "a bank support agent" },
  { id: "coworker-chat", text: "A colleague asks about your weekend before a call starts.", role: "a colleague on a video call" },
  { id: "explain-delay", text: "Your task will take longer than planned. Tell your manager.", role: "a calm manager" },
  { id: "advice", text: "A friend cannot decide whether to change jobs. Give advice.", role: "a worried friend" },
  { id: "directions", text: "A tourist asks you how to get to the beach.", role: "a lost tourist" },
];

/** Words come back every other lesson; between them, whichever of video / talk was longer ago. */
export function nextLessonType(
  history: Pick<EnglishDayRecord, "completedAt">[],
  activities: Pick<EnglishActivity, "type" | "completedAt">[]
): EnglishLessonType {
  const last = (times: string[]) => times.reduce((m, t) => Math.max(m, Date.parse(t) || 0), 0);
  const words = last(history.map((h) => h.completedAt));
  const video = last(activities.filter((a) => a.type === "video").map((a) => a.completedAt));
  const talk = last(activities.filter((a) => a.type === "talk").map((a) => a.completedAt));
  if (words <= Math.max(video, talk)) return "words";
  return video <= talk ? "video" : "talk";
}

/** First item never done; when all are done, the one done longest ago. */
export function pickNext<T extends { id: string }>(
  items: T[],
  activities: Pick<EnglishActivity, "ref" | "completedAt">[],
  skip: string[] = []
): T {
  const doneAt = new Map<string, number>();
  for (const a of activities) {
    doneAt.set(a.ref, Math.max(doneAt.get(a.ref) ?? 0, Date.parse(a.completedAt) || 0));
  }
  const pool = items.filter((i) => !skip.includes(i.id));
  return [...(pool.length > 0 ? pool : items)].sort(
    (a, b) => (doneAt.get(a.id) ?? 0) - (doneAt.get(b.id) ?? 0)
  )[0]!;
}

/** Video id from any usual YouTube link. */
export function parseYouTubeId(link: string): string | null {
  const m = link
    .trim()
    .match(
      /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})(?![\w-])/
    );
  return m?.[1] ?? null;
}

/** Consecutive days with any lesson, ending today or yesterday. */
export function lessonStreak(dateKeys: string[], now = new Date()): number {
  const days = new Set(dateKeys);
  const cur = new Date(now);
  if (!days.has(todayDateKey(cur))) cur.setDate(cur.getDate() - 1);
  let streak = 0;
  while (days.has(todayDateKey(cur))) {
    streak += 1;
    cur.setDate(cur.getDate() - 1);
  }
  return streak;
}

export const WARMUP_SIZE = 5;

/** Due words for today's warm-up, minus those already repeated today. */
export function warmupWords(
  vocabulary: EnglishVocabWord[],
  srs: Record<string, EnglishWordSRS>,
  now = new Date()
): EnglishVocabWord[] {
  const today = todayDateKey(now);
  const all = Object.values(srs);
  const doneToday = all.filter(
    (r) => r.lastReviewedAt && todayDateKey(new Date(r.lastReviewedAt)) === today
  ).length;
  const byId = new Map(vocabulary.map((w) => [w.id, w]));
  return all
    .filter((r) => isDueForReview(r, now) && byId.has(r.wordId))
    .map((r) => ({ due: r.nextReviewAt, word: byId.get(r.wordId)! }))
    // Everyday words first, work words when there are no others left.
    .sort(
      (a, b) =>
        Number(isTechCategory(a.word.category)) - Number(isTechCategory(b.word.category)) ||
        a.due.localeCompare(b.due)
    )
    .slice(0, Math.max(0, WARMUP_SIZE - doneToday))
    .map((x) => x.word);
}
