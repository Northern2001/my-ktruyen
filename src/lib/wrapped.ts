// Wrapped 2026: everything the story reads lives here, so it is easy to edit.
//
// REAL data (computed, nothing to fill in):
//   - days together / milestones / love-tree step  -> loveStartDate + the same rules as the love tree
//   - photo count + busiest month                  -> public/memory-media/manifest.json
//   - days of waiting                              -> countdownStart / meetDate
//   - the letter                                   -> love-letter.ts
//
// PLACEHOLDER data (marked `placeholder: true`, shown with a "SỐ LIỆU MẪU" tag until you replace it):
//   - `wrappedFacts`   messages, calls, miles, ...
//   - `wrappedSongs`   your top songs of the year
//   - `wrappedWeather` how many days of each weather the garden saw
//   - `wrappedAwards`  fun superlatives
//   - `wrappedPhotos`  extra photos for the mosaic (e.g. Instagram downloads copied into public/)
// Flip `placeholder` to false once a block holds the real thing.

import manifest from "../../public/memory-media/manifest.json";
import { countdownPhotos, countdownStart, meetDate, startOfDay } from "./countdown";
import { loveStartDate } from "./love-date";
import { letterDate, letterParagraphs } from "./love-letter";
import { loveTree } from "../components/loveTreeContent";
import { depthForStep } from "../components/loveTreeGrowth";

export const wrappedYear = 2026;
export const wrappedNames = { him: "Bắc", her: "Truyền" } as const;

const DAY = 86_400_000;
const daysPerStep = 3; // keep in sync with LoveTree.tsx
const dayMilestones = [1, 30, 50, 100, 150, 200, 250, 300, 365, 500]; // keep in sync with InLoveCounter.tsx
const monthNames = ["Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6", "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"];

// ---- PLACEHOLDERS: edit me ------------------------------------------------

export const wrappedFacts = {
  placeholder: true,
  messages: 48_620, // tin nhắn
  callHours: 312, // giờ gọi video
  goodMorning: 189, // lần chúc buổi sáng
  firstSay: "Anh yêu em", // câu nói nhiều nhất
  firstSayCount: 1_204,
  kmApart: 2_000, // khoảng cách thật, km
};

export const wrappedSongs = {
  placeholder: true,
  tracks: [
    { title: "Một ly", artist: "Dangrangto", plays: 126 },
    { title: "Món quà", artist: "Dangrangto", plays: 98 },
    { title: "Đắm say trong tình yêu", artist: "Dangrangto", plays: 87 },
    { title: "ĐỢI", artist: "52Hz", plays: 64 },
    { title: "Hug me", artist: "邹沛沛", plays: 51 },
  ],
};

export const wrappedWeather = {
  placeholder: true,
  // days the garden saw each sky, over the whole year so far
  days: { clear: 61, cloudy: 40, rain: 33, wind: 12, storm: 6, snow: 2 } as Record<string, number>,
  favourite: "Nắng",
};

export const wrappedAwards = {
  placeholder: true,
  items: [
    { icon: "🌙", title: "Cú đêm của năm", who: "Truyền", note: "Thức khuya nhất để nói chuyện với anh" },
    { icon: "💬", title: "Nhắn trước nhiều nhất", who: "Bắc", note: "Luôn là người mở lời mỗi sáng" },
    { icon: "🍜", title: "Chọn đồ ăn lâu nhất", who: "Cả hai", note: "“Em ăn gì cũng được”" },
    { icon: "😭", title: "Khóc vì phim nhiều nhất", who: "Truyền", note: "Và anh luôn đưa khăn giấy qua màn hình" },
  ],
};

// Extra photos (paths under public/) shown in the mosaic after the real ones.
export const wrappedPhotos = { placeholder: false, extra: [] as string[] };

// ---- computed data ----------------------------------------------------------

export type WrappedStats = {
  daysTogether: number;
  tree: { step: number; flowers: number; layers: number; stage: string };
  milestonesHit: number[];
  nextMilestone: { days: number; left: number } | null;
  waitDays: number;
  waitTotal: number;
  photos: { count: number; videos: number; busiestMonth: string | null; busiestCount: number; mosaic: string[] };
  letterOpened: boolean;
  letterLine: string;
};

const mediaItems = (manifest as { items: { type: string; createdTime: string }[] }).items;

export function computeStats(todayKey: number): WrappedStats {
  const yearEnd = startOfDay(new Date(wrappedYear, 11, 31));
  const today = Math.min(todayKey, yearEnd);
  const daysTogether = Math.max(0, Math.floor((today - startOfDay(loveStartDate)) / DAY));

  const step = Math.floor(daysTogether / daysPerStep);
  const stage = loveTree.stages.reduce((idx, s, i) => (daysTogether >= s.from ? i : idx), 0);
  const milestonesHit = dayMilestones.filter((m) => m <= daysTogether);
  const next = dayMilestones.find((m) => m > daysTogether);

  const waitTotal = Math.round((meetDate.getTime() - startOfDay(countdownStart)) / DAY);
  const waitDays = Math.min(waitTotal, Math.max(0, Math.round((today - startOfDay(countdownStart)) / DAY)));

  const photosOnly = mediaItems.filter((m) => m.type === "image");
  const perMonth = new Map<number, number>();
  for (const m of mediaItems) {
    const d = new Date(m.createdTime);
    if (d.getFullYear() !== wrappedYear) continue;
    perMonth.set(d.getMonth(), (perMonth.get(d.getMonth()) ?? 0) + 1);
  }
  const top = [...perMonth.entries()].sort((a, b) => b[1] - a[1])[0];

  return {
    daysTogether,
    tree: { step, flowers: Math.max(0, Math.min(16, step - 2)), layers: depthForStep(step), stage: loveTree.stages[stage].name },
    milestonesHit,
    nextMilestone: next ? { days: next, left: next - daysTogether } : null,
    waitDays,
    waitTotal,
    photos: {
      count: photosOnly.length,
      videos: mediaItems.length - photosOnly.length,
      busiestMonth: top ? monthNames[top[0]] : null,
      busiestCount: top ? top[1] : 0,
      mosaic: [...wrappedPhotos.extra, ...countdownPhotos].slice(0, 20),
    },
    letterOpened: todayKey >= startOfDay(letterDate),
    letterLine: letterParagraphs[letterParagraphs.length - 2].split(".")[0] + ".",
  };
}

export const wrappedDate = (d: Date) => `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`;
