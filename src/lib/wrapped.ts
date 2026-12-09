// Wrapped 2026: everything the story reads comes from here.
//
// REAL data, computed from the app:
//   - days together, milestones, love-tree step   -> loveStartDate + the love tree rules
//   - photos by month, busiest month              -> public/memory-media/manifest.json
//   - days of waiting                             -> countdownStart / meetDate
//   - the letter line                             -> love-letter.ts
//
// Instagram data (messages, "nhớ", "yêu", calls, who wins each) lives in ./wrapped-data.json.
// It is SAMPLE data (`placeholder: true`) until you run the exporter on your real chat:
//   node scripts/wrapped-from-instagram.mjs "<chat folder>" --him "Bắc" --her "Truyền" \
//        --him-photos <instaloader folder> --her-photos <instaloader folder>
// which rewrites wrapped-data.json with `placeholder: false` and copies the 2026 photos into public/wrapped-photos/.

import manifest from "../../public/memory-media/manifest.json";
import rawData from "./wrapped-data.json";
import { countdownPhotos, countdownStart, meetDate, startOfDay } from "./countdown";
import { loveStartDate } from "./love-date";
import { letterParagraphs } from "./love-letter";
import { loveTree } from "../components/loveTreeContent";
import { depthForStep } from "../components/loveTreeGrowth";

export const wrappedYear = 2026;
export const wrappedNames = { him: "Bắc", her: "Truyền" } as const;
// Portraits already in the app. Replace with better ones any time.
export const wrappedPortraits = { him: "/images/inlove/bac.png", her: "/images/inlove/truyen.jpg" } as const;

type Pair = { him: number; her: number };
export type WrappedData = {
  placeholder: boolean;
  source: string;
  year: number;
  messages: Pair;
  nho: Pair;
  yeu: Pair;
  nightOwl: Pair;
  photosSent: Pair;
  calls: Pair & { totalMinutes: number; longestMinutes: number };
  perMonth: number[];
  busiestDay: { date: string; count: number };
  videosSent: Pair;
  voiceSent: Pair;
  reactions: Pair;
  shares: Pair;
  goodnight: Pair;
  sorry: Pair;
  conversationStarters: Pair;
  avgWords: Pair;
  longestMessageWords: number;
  replyMinutes: Pair; // median minutes to answer the other person
  perHour: number[]; // 24 buckets, messages per hour of day
  activeDays: number;
  spanDays: number;
  longestStreak: number;
  longestSilenceHours: number;
  firstDate: string;
  topEmojis: { emoji: string; count: number }[];
  photos: { him: string[]; her: string[]; together: string[] };
};
export const wrappedData = rawData as WrappedData;

const DAY = 86_400_000;
const daysPerStep = 3; // keep in sync with LoveTree.tsx
const dayMilestones = [1, 30, 50, 100, 150, 200, 250, 300, 365, 500]; // keep in sync with InLoveCounter.tsx
const monthNames = ["Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6", "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"];

// Hand-picked private photos of the two of them, a few per month since 11.07.
// They are NEVER committed or deployed: the files and highlights.json live in the gitignored
// public/wrapped-photos/ and the page loads them at runtime only when they exist (local machine).
export type Highlight = { month: number; file: string; who: "him" | "her" | "both"; pos: string };
export const highlightsUrl = "/wrapped-photos/highlights.json";
/** Months that have photos, each with the featured photo first, then the rest. */
export function highlightMonths(highlights: Highlight[]) {
  return [...new Set(highlights.map((h) => h.month))].map((month) => {
    const list = highlights.filter((h) => h.month === month);
    return { month, label: monthNames[month - 1], hero: list[0], rest: list.slice(1) };
  });
}

type Media = { id: string; type: string; createdTime: string; thumbnailUrl: string; mediaUrl: string; width?: number; height?: number };
const media = (manifest as { items: Media[] }).items
  .filter((m) => new Date(m.createdTime).getFullYear() === wrappedYear)
  .sort((a, b) => a.createdTime.localeCompare(b.createdTime));

export type MonthPhotos = { month: number; label: string; count: number; cover: string };

export type WrappedStats = {
  daysTogether: number;
  tree: { step: number; flowers: number; layers: number; stage: string };
  milestonesHit: number[];
  nextMilestone: { days: number; left: number } | null;
  waitDays: number;
  waitTotal: number;
  photos: { count: number; videos: number; busiest: MonthPhotos | null; months: MonthPhotos[]; days: MonthPhotos[]; all: string[]; him: string[]; her: string[] };
  letterLine: string;
};

export function computeStats(todayKey: number, highlights: Highlight[] = []): WrappedStats {
  const yearEnd = startOfDay(new Date(wrappedYear, 11, 31));
  const today = Math.min(todayKey, yearEnd);
  const daysTogether = Math.max(0, Math.floor((today - startOfDay(loveStartDate)) / DAY));

  const step = Math.floor(daysTogether / daysPerStep);
  const stage = loveTree.stages.reduce((idx, s, i) => (daysTogether >= s.from ? i : idx), 0);
  const next = dayMilestones.find((m) => m > daysTogether);

  const waitTotal = Math.round((meetDate.getTime() - startOfDay(countdownStart)) / DAY);
  const waitDays = Math.min(waitTotal, Math.max(0, Math.round((today - startOfDay(countdownStart)) / DAY)));

  // 2026 photos grouped by month, newest-looking cover = first photo of that month.
  const byMonth = new Map<number, Media[]>();
  for (const m of media) {
    const mo = new Date(m.createdTime).getMonth();
    byMonth.set(mo, [...(byMonth.get(mo) ?? []), m]);
  }
  const months: MonthPhotos[] = [...byMonth.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([mo, list]) => ({ month: mo, label: monthNames[mo], count: list.length, cover: (list.find((m) => m.type === "image") ?? list[0]).thumbnailUrl }));
  // Most photographed days (a year of photos may sit in a single month, so days read better than months).
  const byDay = new Map<string, Media[]>();
  for (const m of media) {
    const k = m.createdTime.slice(0, 10);
    byDay.set(k, [...(byDay.get(k) ?? []), m]);
  }
  const days: MonthPhotos[] = [...byDay.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 6)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([k, list]) => ({ month: Number(k.slice(5, 7)) - 1, label: `${k.slice(8, 10)}.${k.slice(5, 7)}`, count: list.length, cover: (list.find((m) => m.type === "image") ?? list[0]).thumbnailUrl }));
  const busiest = [...months].sort((a, b) => b.count - a.count)[0] ?? null;

  // Full-bleed backgrounds want real portrait photos first; video posters and wide frames come last.
  const rank = (m: Media) => (m.type !== "image" ? 2 : (m.height ?? 0) >= (m.width ?? 0) ? 0 : 1);
  const own = [...media].sort((a, b) => rank(a) - rank(b)).map((m) => m.thumbnailUrl);
  const hl = (who: Highlight["who"]) => highlights.filter((h) => h.who === who).map((h) => h.file);
  const imported = [...hl("both"), ...wrappedData.photos.together, ...hl("him"), ...wrappedData.photos.him, ...hl("her"), ...wrappedData.photos.her];
  const all = [...imported, ...own, ...countdownPhotos.filter((p) => !own.includes(p))];

  return {
    daysTogether,
    tree: { step, flowers: Math.max(0, Math.min(16, step - 2)), layers: depthForStep(step), stage: loveTree.stages[stage].name },
    milestonesHit: dayMilestones.filter((m) => m <= daysTogether),
    nextMilestone: next ? { days: next, left: next - daysTogether } : null,
    waitDays,
    waitTotal,
    photos: {
      count: media.filter((m) => m.type === "image").length + wrappedData.photos.together.length + wrappedData.photos.him.length + wrappedData.photos.her.length,
      videos: media.filter((m) => m.type !== "image").length,
      busiest,
      months,
      days,
      all,
      him: [...hl("him"), ...wrappedData.photos.him, wrappedPortraits.him],
      her: [...hl("her"), ...wrappedData.photos.her, wrappedPortraits.her],
    },
    letterLine: letterParagraphs[letterParagraphs.length - 2].split(".")[0] + ".",
  };
}

/** Who wins a head-to-head, with the gap. */
export function duel(p: Pair) {
  const winner = p.him === p.her ? null : p.him > p.her ? "him" : "her";
  return { winner, gap: Math.abs(p.him - p.her), total: p.him + p.her } as const;
}
