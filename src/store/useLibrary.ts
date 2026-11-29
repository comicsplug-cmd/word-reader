import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface ProgressEntry {
  chapterIndex: number;
  ratio: number;
  updatedAt: number;
  completed: boolean;
}

interface LibraryState {
  saved: Record<string, number>;
  progress: Record<string, ProgressEntry>;
  finished: Record<string, number>;
  readChapters: Record<string, number[]>;
  secondsByDay: Record<string, number>;
  toggleSaved: (bookId: string) => void;
  saveBook: (bookId: string) => void;
  removeSaved: (bookId: string) => void;
  setProgress: (bookId: string, chapterIndex: number, ratio?: number) => void;
  finishBook: (bookId: string) => void;
  markChapterRead: (bookId: string, chapterIndex: number) => void;
  addReadingSeconds: (seconds: number) => void;
  resetBook: (bookId: string) => void;
}

export function dayKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const useLibrary = create<LibraryState>()(
  persist(
    (set, get) => ({
      saved: {},
      progress: {},
      finished: {},
      readChapters: {},
      secondsByDay: {},

      toggleSaved: bookId =>
        set(state => {
          const saved = { ...state.saved };
          if (saved[bookId]) delete saved[bookId];
          else saved[bookId] = Date.now();
          return { saved };
        }),

      saveBook: bookId =>
        set(state =>
          state.saved[bookId]
            ? state
            : { saved: { ...state.saved, [bookId]: Date.now() } },
        ),

      removeSaved: bookId =>
        set(state => {
          const saved = { ...state.saved };
          delete saved[bookId];
          return { saved };
        }),

      setProgress: (bookId, chapterIndex, ratio = 0) =>
        set(state => ({
          progress: {
            ...state.progress,
            [bookId]: {
              chapterIndex,
              ratio,
              updatedAt: Date.now(),
              completed: Boolean(state.progress[bookId]?.completed),
            },
          },
        })),

      finishBook: bookId =>
        set(state => ({
          finished: { ...state.finished, [bookId]: Date.now() },
          progress: state.progress[bookId]
            ? {
                ...state.progress,
                [bookId]: {
                  ...state.progress[bookId],
                  completed: true,
                  ratio: 1,
                  updatedAt: Date.now(),
                },
              }
            : state.progress,
        })),

      markChapterRead: (bookId, chapterIndex) =>
        set(state => {
          const existing = state.readChapters[bookId] ?? [];
          if (existing.includes(chapterIndex)) return state;
          return {
            readChapters: {
              ...state.readChapters,
              [bookId]: [...existing, chapterIndex].sort((a, b) => a - b),
            },
          };
        }),

      addReadingSeconds: seconds => {
        if (seconds < 1) return;
        const key = dayKey();
        set(state => ({
          secondsByDay: {
            ...state.secondsByDay,
            [key]: (state.secondsByDay[key] ?? 0) + Math.round(seconds),
          },
        }));
      },

      resetBook: bookId => {
        const state = get();
        const progress = { ...state.progress };
        const finished = { ...state.finished };
        const readChapters = { ...state.readChapters };
        delete progress[bookId];
        delete finished[bookId];
        delete readChapters[bookId];
        set({ progress, finished, readChapters });
      },
    }),
    {
      name: 'word-library-v1',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

export function readingStreak(secondsByDay: Record<string, number>): number {
  let streak = 0;
  const cursor = new Date();
  // A day still counts while today's reading is under a minute, so the streak
  // doesn't disappear in the morning.
  if ((secondsByDay[dayKey(cursor)] ?? 0) < 60) {
    cursor.setDate(cursor.getDate() - 1);
  }
  for (;;) {
    const key = dayKey(cursor);
    if ((secondsByDay[key] ?? 0) >= 60) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function weekActivity(secondsByDay: Record<string, number>) {
  const today = new Date();
  const days: Array<{ label: string; key: string; seconds: number }> = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - offset);
    const key = dayKey(date);
    days.push({
      label: date.toLocaleDateString(undefined, { weekday: 'narrow' }),
      key,
      seconds: secondsByDay[key] ?? 0,
    });
  }
  return days;
}
