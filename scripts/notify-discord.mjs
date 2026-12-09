// Báo cáo hằng ngày lên Discord: thay đổi bên trong app (cây tình yêu, mốc yêu,
// countdown) + các commit mới trong 24h qua.
// Dùng: DISCORD_WEBHOOK_URL=... node scripts/notify-discord.mjs
//
// Các hằng số bên dưới phải khớp với app:
//  - loveStart / daysPerStep / stages  -> src/lib/love-date.ts, LoveTree.tsx, loveTreeContent.ts
//  - meetDate / countdownStart / photos -> src/lib/countdown.ts
//  - dayMilestones                      -> InLoveCounter.tsx
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const webhook = process.env.DISCORD_WEBHOOK_URL;
if (!webhook) {
  console.error("Thiếu DISCORD_WEBHOOK_URL");
  process.exit(1);
}

const DAY = 86_400_000;
const loveStart = [2026, 7, 11]; // 11/07/2026
const meet = [2027, 1, 1]; // 01/01/2027
const countdownStart = [2026, 11, 11]; // 11/11/2026
const daysPerStep = 3;
const dayMilestones = [1, 30, 50, 100, 150, 200, 250, 300, 365, 500, 600, 700, 800, 900, 1000, 1500, 2000];
const stages = [
  [0, "Hạt giống"], [3, "Mầm non"], [30, "Cây con"], [102, "Nụ hoa"], [183, "Hoa nở"], [365, "Cây đại thụ"],
];
const depthSteps = [1, 4, 9, 16, 26, 40, 60];
const holidays = { "12-25": "🎄 Giáng sinh", "12-31": "🎆 Giao thừa" };

// "Hôm nay" theo giờ Việt Nam, tính theo số ngày UTC để không lệch múi giờ.
const vn = new Date(Date.now() + 7 * 3_600_000);
const today = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate());
const utc = ([y, m, d]) => Date.UTC(y, m - 1, d);
const fmt = (ms) => {
  const d = new Date(ms);
  return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;
};
const photoCount = (() => {
  const m = readFileSync("src/lib/countdown.ts", "utf8").match(/countdownPhotos = \[([\s\S]*?)\] as const/);
  return m ? (m[1].match(/"/g) ?? []).length / 2 : 1;
})();

const fields = [];

// --- Cây tình yêu ---
const days = Math.max(0, Math.round((today - utc(loveStart)) / DAY));
const step = Math.floor(days / daysPerStep);
const stage = stages.reduce((n, [from, name]) => (days >= from ? name : n), stages[0][1]);
const depth = depthSteps.reduce((d, from, i) => (step >= from ? i + 1 : d), 0);
const grewToday = days > 0 && days % daysPerStep === 0;
const nextIn = daysPerStep - (days % daysPerStep);
const stageToday = stages.find(([from]) => from === days);
const treeLines = [`Ngày yêu thứ **${days + 1}** · giai đoạn **${stage}** (bước ${step})`];
if (grewToday) {
  treeLines.push(`🌱 **Hôm nay cây lớn thêm một bước!** Hoa: ${Math.max(0, Math.min(16, step - 2))}/16 · ${depth} tầng cành`);
  if (depthSteps.includes(step)) treeLines.push(`🌿 Mọc thêm tầng cành mới (tầng ${depth})`);
} else {
  treeLines.push(`Cây đổi sau ${nextIn} ngày nữa`);
}
if (stageToday) treeLines.push(`✨ Cây lên giai đoạn mới: **${stageToday[1]}**`);
fields.push({ name: "🌳 Cây tình yêu", value: treeLines.join("\n") });

// --- Mốc yêu ---
const hit = dayMilestones.find((m) => m === days);
const next = dayMilestones.find((m) => m > days);
const loveLines = [];
if (hit) loveLines.push(`🎉 **Hôm nay tròn ${hit} ngày yêu nhau!**`);
const anniv = (() => {
  const [, m, d] = loveStart;
  return vn.getUTCMonth() + 1 === m && vn.getUTCDate() === d && vn.getUTCFullYear() > loveStart[0]
    ? `💍 Kỷ niệm ${vn.getUTCFullYear() - loveStart[0]} năm yêu nhau!` : null;
})();
if (anniv) loveLines.push(anniv);
if (next) loveLines.push(`Mốc tiếp theo: **${next} ngày** (${fmt(utc(loveStart) + next * DAY)}), còn ${next - days} ngày`);
fields.push({ name: "💞 Đếm ngày yêu", value: loveLines.join("\n") || "—" });

// --- Countdown ---
const left = Math.max(0, Math.round((utc(meet) - today) / DAY));
const total = Math.round((utc(meet) - utc(countdownStart)) / DAY);
const cdLines = [];
if (left === 0) {
  cdLines.push("💗 **Hôm nay là ngày gặp nhau!** Chào năm mới 2027!");
} else if (today < utc(countdownStart)) {
  cdLines.push(`Chưa bắt đầu, còn ${left} ngày nữa là gặp nhau`);
} else {
  const i = total - left; // chỉ số ô ảnh của hôm nay
  cdLines.push(`Còn **${left} ngày** nữa là gặp nhau (01/01/2027) · đã qua ${i}/${total} ngày`);
  cdLines.push(`🖼️ Hôm nay mở khoá ảnh số ${(i % photoCount) + 1}/${photoCount}`);
}
const key = `${String(vn.getUTCMonth() + 1)}-${vn.getUTCDate()}`;
if (holidays[key]) cdLines.push(`${holidays[key]} hôm nay!`);
fields.push({ name: "⏳ Countdown", value: cdLines.join("\n") });

// --- Commit mới ---
try {
  const out = execFileSync("git", ["log", "--since=24 hours ago", "--no-merges", "--pretty=format:%h\t%s"], { encoding: "utf8" }).trim();
  if (out) {
    const repo = process.env.GITHUB_REPOSITORY;
    let v = out.split("\n").map((l) => {
      const [sha, ...r] = l.split("\t");
      return repo ? `• [\`${sha}\`](https://github.com/${repo}/commit/${sha}) ${r.join("\t")}` : `• \`${sha}\` ${r.join("\t")}`;
    }).join("\n");
    if (v.length > 1000) v = v.slice(0, 990) + "\n…";
    fields.push({ name: "🛠️ Cập nhật app hôm nay", value: v });
  }
} catch {}

// Bức thư kỷ niệm mở khoá ngày 11/12/2026 (src/lib/love-letter.ts).
const letterToday = today === utc([2026, 12, 11]);
const letterUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://northern2001.github.io/my-ktruyen";

const res = await fetch(webhook, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    embeds: [{
      title: letterToday ? "💌 Hôm nay có một bức thư dành cho em" : `💗 MKT · ngày ${fmt(today)}`,
      ...(letterToday ? { url: letterUrl } : {}),
      color: 0xff4fa3,
      fields,
      timestamp: new Date().toISOString(),
    }],
  }),
});
if (!res.ok) {
  console.error("Discord trả lỗi", res.status, await res.text());
  process.exit(1);
}
console.log("Đã gửi báo cáo lên Discord.");
