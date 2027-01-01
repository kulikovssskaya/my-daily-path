import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  EnglishActivity,
  EnglishDailySession,
  EnglishDayRecord,
  EnglishSettings,
  EnglishStats,
  EnglishVocabWord,
  EnglishWordSRS,
} from "@/types";
import { uid } from "@/lib/utils";
import {
  advanceSRS,
  createInitialSRS,
  isDueForReview,
  scoreRecommendations,
  todayDateKey,
  updateStreak,
} from "@/lib/englishSrs";
import { aiWordToDomain } from "@/lib/englishConstants";
import { normalizeEnglishTerm } from "@/lib/englishVocabMix";
import { buildQuizQuestions, sessionScore, checkAnswer } from "@/lib/englishQuiz";
import { matchesTranslation } from "@/lib/englishAnswerMatch";
import { computeStatsFromHistory } from "@/lib/englishStats";
import {
  finalizeEnglishState,
  mergeEnglishPersistStates,
  type EnglishPersistState,
} from "@/lib/sync/englishBlobMerge";
import type { EnglishVocabDrop } from "@/lib/ai/schemas";

const DEFAULT_SETTINGS: EnglishSettings = {
  dailyWordCount: 10,
  dropPoolSize: 20,
  focusCategories: ["everyday", "it", "ml", "analytics", "phrasal", "idiom"],
  level: "B1-B2",
};

const DEFAULT_STATS: EnglishStats = {
  streak: 0,
  totalWordsLearned: 0,
  totalSessionsCompleted: 0,
  averageScore: 0,
};

interface EnglishState {
  settings: EnglishSettings;
  vocabulary: EnglishVocabWord[];
  favoriteWordIds: string[];
  activeSession: EnglishDailySession | null;
  srs: Record<string, EnglishWordSRS>;
  history: EnglishDayRecord[];
  /** Finished video and talk lessons, newest first. */
  activities: EnglishActivity[];
  stats: EnglishStats;
  quizQuestions: ReturnType<typeof buildQuizQuestions>;

  updateSettings: (patch: Partial<EnglishSettings>) => void;
  applyVocabDrop: (drop: EnglishVocabDrop) => void;
  toggleFavorite: (wordId: string) => void;
  toggleSelectWord: (wordId: string) => void;
  confirmSelection: () => { ok: boolean; error?: string };
  setUserExample: (wordId: string, example: string) => void;
  rateFlashcard: (wordId: string, result: "know" | "unknown") => void;
  finishStudyCard: () => void;
  recordMatchingPair: () => void;
  completeMatching: () => void;
  startQuiz: () => void;
  answerQuiz: (questionId: string, answer: string) => boolean;
  nextQuiz: () => void;
  submitFinalReview: (answers: Record<string, string>) => { score: number; recommendations: string[] };
  getWord: (id: string) => EnglishVocabWord | undefined;
  getSessionWords: () => EnglishVocabWord[];
  getDueWords: () => EnglishVocabWord[];
  resetTodaySession: () => void;
  ensureHistoryBackfill: () => void;
  expireStaleSession: () => void;
  /** Return to an earlier step; chosen words stay chosen. */
  backToStep: (phase: "select" | "flashcards") => void;
  /** Warm-up answer: moves the word along spaced repetition. */
  reviewWord: (wordId: string, known: boolean) => void;
  addActivity: (a: Pick<EnglishActivity, "type" | "ref" | "title">) => void;
  /** Saves a phrase for repetition. Returns false if it is already there. */
  addPhrase: (word: Omit<EnglishVocabWord, "id" | "createdAt">) => boolean;
}

function emptySession(dateKey: string, dropWordIds: string[]): EnglishDailySession {
  return {
    id: uid("sess"),
    dateKey,
    dropWordIds,
    selectedWordIds: [],
    phase: "select",
    flashcardIndex: 0,
    flashcardResults: {},
    matchingCorrect: 0,
    matchingDone: false,
    quizProgress: 0,
    quizCorrect: 0,
    reviewAnswers: {},
  };
}

export const useEnglishStore = create<EnglishState>()(
  persist(
    (set, get) => ({
      settings: DEFAULT_SETTINGS,
      vocabulary: [],
      favoriteWordIds: [],
      activeSession: null,
      srs: {},
      history: [],
      activities: [],
      stats: DEFAULT_STATS,
      quizQuestions: [],

      updateSettings: (patch) =>
        set((s) => ({ settings: { ...s.settings, ...patch } })),

      applyVocabDrop: (drop) => {
        const dateKey = todayDateKey();
        set((s) => {
          const vocabulary = [...s.vocabulary];
          const dropWords: EnglishVocabWord[] = [];
          for (const raw of drop.words) {
            const w = aiWordToDomain(raw);
            const existing = vocabulary.find(
              (v) => v.term.toLowerCase() === w.term.toLowerCase()
            );
            if (existing) {
              dropWords.push(existing);
            } else {
              vocabulary.push(w);
              dropWords.push(w);
            }
          }
          return {
            vocabulary,
            activeSession: emptySession(
              dateKey,
              dropWords.map((w) => w.id)
            ),
            favoriteWordIds: [],
          };
        });
      },

      toggleFavorite: (wordId) =>
        set((s) => {
          const fav = new Set(s.favoriteWordIds);
          if (fav.has(wordId)) fav.delete(wordId);
          else fav.add(wordId);
          const selected = new Set(s.activeSession?.selectedWordIds ?? []);
          if (fav.has(wordId)) selected.add(wordId);
          else selected.delete(wordId);
          return {
            favoriteWordIds: [...fav],
            activeSession: s.activeSession
              ? { ...s.activeSession, selectedWordIds: [...selected] }
              : null,
          };
        }),

      toggleSelectWord: (wordId) =>
        set((s) => {
          if (!s.activeSession) return s;
          const selected = new Set(s.activeSession.selectedWordIds);
          if (selected.has(wordId)) selected.delete(wordId);
          else selected.add(wordId);
          const fav = new Set(s.favoriteWordIds);
          if (selected.has(wordId)) fav.add(wordId);
          else fav.delete(wordId);
          return {
            favoriteWordIds: [...fav],
            activeSession: {
              ...s.activeSession,
              selectedWordIds: [...selected],
            },
          };
        }),

      confirmSelection: () => {
        const { activeSession, settings } = get();
        if (!activeSession) return { ok: false, error: "No active session." };
        const n = activeSession.selectedWordIds.length;
        if (n !== settings.dailyWordCount) {
          return {
            ok: false,
            error: `Select exactly ${settings.dailyWordCount} words (currently ${n}).`,
          };
        }
        set({
          activeSession: {
            ...activeSession,
            phase: "flashcards",
            flashcardIndex: 0,
            flashcardResults: {},
          },
        });
        return { ok: true };
      },

      setUserExample: (wordId, example) =>
        set((s) => ({
          vocabulary: s.vocabulary.map((w) =>
            w.id === wordId ? { ...w, userExample: example.trim() || undefined } : w
          ),
        })),

      rateFlashcard: (wordId, result) =>
        set((s) => {
          if (!s.activeSession) return s;
          if (s.activeSession.flashcardResults[wordId]) return s;

          const word = s.vocabulary.find((w) => w.id === wordId);
          const srs = { ...s.srs };
          if (word) {
            const existing = srs[wordId] ?? createInitialSRS(wordId, word.term);
            srs[wordId] = advanceSRS(existing, result === "know");
          }

          const flashcardResults = {
            ...s.activeSession.flashcardResults,
            [wordId]: result,
          };
          const sessionWords = s.activeSession.selectedWordIds;
          const ratedCount = sessionWords.filter((id) => flashcardResults[id]).length;

          if (ratedCount >= sessionWords.length) {
            const sessionWordsObjs = sessionWords
              .map((id) => s.vocabulary.find((w) => w.id === id))
              .filter(Boolean) as EnglishVocabWord[];
            return {
              srs,
              quizQuestions: buildQuizQuestions(sessionWordsObjs),
              activeSession: {
                ...s.activeSession,
                phase: "quiz",
                flashcardIndex: sessionWords.length,
                flashcardResults,
                matchingCorrect: 0,
                matchingDone: false,
                quizProgress: 0,
                quizCorrect: 0,
              },
            };
          }

          return {
            srs,
            activeSession: {
              ...s.activeSession,
              flashcardIndex: ratedCount,
              flashcardResults,
            },
          };
        }),

      finishStudyCard: () =>
        set((s) => {
          if (!s.activeSession) return s;
          const sessionWords = s.activeSession.selectedWordIds
            .map((id) => s.vocabulary.find((w) => w.id === id))
            .filter(Boolean) as EnglishVocabWord[];
          return {
            quizQuestions: buildQuizQuestions(sessionWords),
            activeSession: {
              ...s.activeSession,
              phase: "quiz",
              flashcardIndex: sessionWords.length,
              matchingCorrect: 0,
              matchingDone: false,
              quizProgress: 0,
              quizCorrect: 0,
            },
          };
        }),

      recordMatchingPair: () =>
        set((s) => {
          if (!s.activeSession) return s;
          // Practice is not scored: only the final test moves spaced repetition,
          // otherwise one session pushes a word straight to the 30-day interval.
          return {
            activeSession: {
              ...s.activeSession,
              matchingCorrect: Math.min(
                s.activeSession.matchingCorrect + 1,
                s.activeSession.selectedWordIds.length
              ),
            },
          };
        }),

      completeMatching: () =>
        set((s) => {
          if (!s.activeSession) return s;
          return {
            activeSession: { ...s.activeSession, matchingDone: true },
          };
        }),

      startQuiz: () =>
        set((s) => {
          const words = get().getSessionWords();
          return {
            quizQuestions: buildQuizQuestions(words),
            activeSession: s.activeSession
              ? { ...s.activeSession, phase: "quiz", quizProgress: 0, quizCorrect: 0 }
              : null,
          };
        }),

      answerQuiz: (questionId, answer) => {
        const { quizQuestions, activeSession } = get();
        if (!activeSession) return false;
        const q = quizQuestions.find((x) => x.id === questionId);
        if (!q) return false;
        const correct = checkAnswer(q, answer);
        set({
          activeSession: {
            ...activeSession,
            quizProgress: activeSession.quizProgress + 1,
            quizCorrect: activeSession.quizCorrect + (correct ? 1 : 0),
          },
        });
        return correct;
      },

      nextQuiz: () =>
        set((s) => {
          if (!s.activeSession) return s;
          const done = s.activeSession.quizProgress >= s.quizQuestions.length;
          if (!done) return s;
          return {
            activeSession: { ...s.activeSession, phase: "review" },
          };
        }),

      submitFinalReview: (answers) => {
        const s = get();
        if (!s.activeSession || s.activeSession.phase === "complete") {
          return { score: 0, recommendations: [] };
        }

        const dateKey = todayDateKey();

        const words = s.getSessionWords();
        let correct = 0;
        const unknownTerms: string[] = [];
        const reviewAnswers: Record<string, boolean> = {};

        for (const word of words) {
          const given = answers[word.id] ?? "";
          const ok = matchesTranslation(given, word.translationRu);
          reviewAnswers[word.id] = ok;
          if (ok) correct += 1;
          else unknownTerms.push(word.term);
        }

        const reviewScore = sessionScore(correct, words.length);
        const score = reviewScore;
        const recommendations = scoreRecommendations(score, unknownTerms);
        const streakUpdate = updateStreak(
          s.stats.streak,
          s.stats.lastStudyDate,
          dateKey
        );

        const srs = { ...s.srs };
        for (const word of words) {
          const ok = reviewAnswers[word.id];
          const existing = srs[word.id] ?? createInitialSRS(word.id, word.term);
          srs[word.id] = advanceSRS(existing, ok);
        }

        const record: EnglishDayRecord = {
          id: uid("day"),
          dateKey,
          // A second session on the same day adds to the day instead of erasing it.
          wordIds: [
            ...new Set([
              ...(s.history.find((h) => h.dateKey === dateKey)?.wordIds ?? []),
              ...words.map((w) => w.id),
            ]),
          ],
          finalScore: score,
          completedAt: new Date().toISOString(),
        };

        const history = [
          record,
          ...s.history.filter((h) => h.dateKey !== dateKey),
        ].slice(0, 120);

        set({
          srs,
          activeSession: {
            ...s.activeSession,
            dateKey,
            phase: "complete",
            finalScore: score,
            recommendations,
            reviewAnswers,
            completedAt: new Date().toISOString(),
          },
          history,
          stats: {
            ...computeStatsFromHistory(history, s.vocabulary),
            streak: streakUpdate.streak,
            lastStudyDate: streakUpdate.lastStudyDate,
          },
        });

        return { score, recommendations };
      },

      backToStep: (phase) =>
        set((s) =>
          s.activeSession
            ? {
                quizQuestions: [],
                activeSession: {
                  ...s.activeSession,
                  phase,
                  matchingCorrect: 0,
                  matchingDone: false,
                  quizProgress: 0,
                  quizCorrect: 0,
                },
              }
            : s
        ),

      reviewWord: (wordId, known) =>
        set((s) => {
          const cur = s.srs[wordId];
          return cur ? { srs: { ...s.srs, [wordId]: advanceSRS(cur, known) } } : s;
        }),

      addActivity: (a) =>
        set((s) => ({
          activities: [
            { ...a, id: uid("act"), dateKey: todayDateKey(), completedAt: new Date().toISOString() },
            ...s.activities,
          ].slice(0, 365),
        })),

      addPhrase: (raw) => {
        const key = normalizeEnglishTerm(raw.term);
        if (get().vocabulary.some((w) => normalizeEnglishTerm(w.term) === key)) return false;
        const word = aiWordToDomain(raw);
        set((s) => ({
          vocabulary: [...s.vocabulary, word],
          srs: { ...s.srs, [word.id]: createInitialSRS(word.id, word.term) },
        }));
        return true;
      },

      getWord: (id) => get().vocabulary.find((w) => w.id === id),

      getSessionWords: () => {
        const { activeSession, vocabulary } = get();
        if (!activeSession) return [];
        return activeSession.selectedWordIds
          .map((id) => vocabulary.find((w) => w.id === id))
          .filter(Boolean) as EnglishVocabWord[];
      },

      getDueWords: () => {
        const { srs, vocabulary } = get();
        return Object.values(srs)
          .filter((r) => isDueForReview(r))
          .map((r) => vocabulary.find((w) => w.id === r.wordId))
          .filter(Boolean) as EnglishVocabWord[];
      },

      resetTodaySession: () =>
        set({ activeSession: null, quizQuestions: [], favoriteWordIds: [] }),

      ensureHistoryBackfill: () =>
        set((s) => finalizeEnglishState(s)),

      expireStaleSession: () =>
        set((s) => {
          const sess = s.activeSession;
          if (!sess) return s;
          if (sess.dateKey === todayDateKey()) return s;
          return { activeSession: null, quizQuestions: [] };
        }),
    }),
    {
      name: "mdp-english",
      version: 7,
      migrate: (persisted) => {
        const wrapper = (persisted ?? {}) as {
          state?: Partial<EnglishState>;
          version?: number;
        };
        const state = wrapper.state ?? (persisted as Partial<EnglishState>);
        const activeSession = state.activeSession
          ? {
              ...state.activeSession,
              matchingCorrect: state.activeSession.matchingCorrect ?? 0,
              matchingDone: state.activeSession.matchingDone ?? false,
            }
          : null;
        const base = {
          settings: { ...DEFAULT_SETTINGS, ...state.settings },
          vocabulary: state.vocabulary ?? [],
          favoriteWordIds: state.favoriteWordIds ?? [],
          activeSession,
          srs: state.srs ?? {},
          history: state.history ?? [],
          activities: state.activities ?? [],
          stats: { ...DEFAULT_STATS, ...state.stats },
        };
        return finalizeEnglishState(base);
      },
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<EnglishState> & {
          state?: Partial<EnglishState>;
        };
        const state = p.state ?? p;
        const currentSlice: EnglishPersistState = {
          settings: current.settings,
          vocabulary: current.vocabulary,
          favoriteWordIds: current.favoriteWordIds,
          activeSession: current.activeSession,
          srs: current.srs,
          history: current.history,
          activities: current.activities,
          stats: current.stats,
        };
        const persistedSlice: EnglishPersistState = {
          settings: { ...DEFAULT_SETTINGS, ...state.settings },
          vocabulary: state.vocabulary ?? [],
          favoriteWordIds: state.favoriteWordIds ?? [],
          activeSession: state.activeSession
            ? {
                ...state.activeSession,
                matchingCorrect: state.activeSession.matchingCorrect ?? 0,
                matchingDone: state.activeSession.matchingDone ?? false,
              }
            : null,
          srs: state.srs ?? {},
          history: state.history ?? [],
          activities: state.activities ?? [],
          stats: { ...DEFAULT_STATS, ...state.stats },
        };
        const merged = finalizeEnglishState(
          mergeEnglishPersistStates(currentSlice, persistedSlice)
        );
        return {
          ...current,
          ...merged,
          quizQuestions: current.quizQuestions,
        };
      },
      partialize: (s) => ({
        settings: s.settings,
        vocabulary: s.vocabulary,
        favoriteWordIds: s.favoriteWordIds,
        activeSession: s.activeSession,
        srs: s.srs,
        history: s.history,
        activities: s.activities,
        stats: s.stats,
      }),
    }
  )
);
