// Builds src/lib/wrapped-data.json for the Wrapped 2026 page from an Instagram data export.
//
// 1. Instagram > Settings > Accounts Center > Your information and permissions > Download your information
//    > Messages, format JSON, date range "2026" (or all time). Unzip it.
// 2. Find the chat with her: <export>/your_instagram_activity/messages/inbox/<name>_<id>/ (has message_1.json ...).
// 3. Run (names must match the display names in the chat):
//      node scripts/wrapped-from-instagram.mjs "<path-to-chat-folder>" --him "Bắc" --her "Truyền" \
//           [--year 2026] [--him-photos <instaloader folder>] [--her-photos <instaloader folder>]
//
// Photos: files from the two Instaloader folders are copied into public/wrapped-photos/{him,her}.
// Only 2026 photos are kept (the date comes from the Instaloader file name 2026-03-05_12-00-00_UTC.jpg, else mtime).
// Nothing is uploaded anywhere; the output is a local JSON file you can commit.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const chatDir = args[0];
const himName = flag("him", "Bắc");
const herName = flag("her", "Truyền");
const year = Number(flag("year", "2026"));
if (!chatDir || !fs.existsSync(chatDir)) {
  console.error("Usage: node scripts/wrapped-from-instagram.mjs <chat folder> --him <name> --her <name>");
  process.exit(1);
}

// Instagram exports UTF-8 text as if it were latin1, so "Bắc" arrives as "Báº¯c".
const fix = (s) => (typeof s === "string" ? Buffer.from(s, "latin1").toString("utf8") : s);
const fold = (s) => s.normalize("NFC").toLowerCase();

// What counts as "nhớ" / "yêu": whole messages containing one of these. Edit freely.
const missPatterns = [/nhớ/u, /\bnho (em|anh|a|e|ban|cau)\b/, /\bmiss (you|u)\b/];
const lovePatterns = [/yêu (em|anh|a|e|nhiều|lắm|cậu|bạn|chồng|vợ)/u, /\b(iu|yeu) (em|anh|a|e|nhieu|lam)\b/, /\b(em|anh) (yêu|iu) (anh|em)\b/u, /\bi love (you|u)\b/, /\byêu\b/u];

const files = fs.readdirSync(chatDir).filter((f) => /^message_\d+\.json$/.test(f));
if (!files.length) {
  console.error("No message_*.json found in", chatDir);
  process.exit(1);
}

const who = (name) => {
  const n = fold(name);
  if (n.includes(fold(himName))) return "him";
  if (n.includes(fold(herName))) return "her";
  return null;
};
const zero = () => ({ him: 0, her: 0 });
const data = {
  placeholder: false,
  source: "instagram",
  year,
  messages: zero(), nho: zero(), yeu: zero(), nightOwl: zero(), photosSent: zero(),
  calls: { him: 0, her: 0, totalMinutes: 0, longestMinutes: 0 },
  perMonth: Array(12).fill(0),
  busiestDay: { date: "", count: 0 },
  // Aggregates only. No message text, attachment names or links ever land in this file.
  videosSent: zero(), voiceSent: zero(), reactions: zero(), shares: zero(),
  goodnight: zero(), sorry: zero(), conversationStarters: zero(),
  avgWords: { him: 0, her: 0 }, longestMessageWords: 0,
  replyMinutes: { him: 0, her: 0 },
  perHour: Array(24).fill(0),
  activeDays: 0, spanDays: 0, longestStreak: 0, longestSilenceHours: 0,
  firstDate: "", topEmojis: [],
  photos: { him: [], her: [], together: [] },
};
const goodnightPatterns = [/ngủ ngon/u, /\bngu ngon\b/, /\bgood ?night\b/];
const sorryPatterns = [/xin lỗi/u, /\bxin loi\b/, /\bsorry\b/];
const emojiRe = /\p{Extended_Pictographic}/gu;
const perDay = new Map();
const wordSum = zero();
const emojiCount = new Map();
const replies = { him: [], her: [] };
const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const all = [];
for (const f of files) {
  const json = JSON.parse(fs.readFileSync(path.join(chatDir, f), "utf8"));
  for (const m of json.messages ?? []) all.push(m);
}
all.sort((a, b) => a.timestamp_ms - b.timestamp_ms);

const GAP = 6 * 3_600_000; // a pause this long means the next message starts a new conversation
let prev = null; // previous counted (non-call) message: { side, t }
for (const m of all) {
  const d = new Date(m.timestamp_ms);
  if (d.getFullYear() !== year) continue;
  const side = who(fix(m.sender_name ?? ""));
  if (!side) continue;

  for (const r of m.reactions ?? []) {
    const rs = who(fix(r.actor ?? ""));
    if (rs) data.reactions[rs] += 1;
  }

  if (typeof m.call_duration === "number") {
    data.calls[side] += 1;
    const min = m.call_duration / 60;
    data.calls.totalMinutes += min;
    data.calls.longestMinutes = Math.max(data.calls.longestMinutes, min);
    continue;
  }
  data.messages[side] += 1;
  data.perMonth[d.getMonth()] += 1;
  data.perHour[d.getHours()] += 1;
  const dayKey = key(d);
  perDay.set(dayKey, (perDay.get(dayKey) ?? 0) + 1);
  if (d.getHours() < 5) data.nightOwl[side] += 1;
  data.photosSent[side] += m.photos?.length ?? 0;
  data.videosSent[side] += m.videos?.length ?? 0;
  data.voiceSent[side] += m.audio_files?.length ?? 0;
  if (m.share) data.shares[side] += 1;

  if (!prev) data.conversationStarters[side] += 1;
  else {
    const gap = m.timestamp_ms - prev.t;
    data.longestSilenceHours = Math.max(data.longestSilenceHours, gap / 3_600_000);
    if (gap >= GAP) data.conversationStarters[side] += 1;
    else if (prev.side !== side) replies[side].push(gap / 60_000);
  }
  prev = { side, t: m.timestamp_ms };

  const raw = fix(m.content ?? "");
  const text = fold(raw);
  if (!text) continue;
  const words = text.split(/\s+/).filter(Boolean).length;
  wordSum[side] += words;
  data.longestMessageWords = Math.max(data.longestMessageWords, words);
  for (const e of raw.match(emojiRe) ?? []) emojiCount.set(e, (emojiCount.get(e) ?? 0) + 1);
  if (missPatterns.some((r) => r.test(text))) data.nho[side] += 1;
  if (lovePatterns.some((r) => r.test(text))) data.yeu[side] += 1;
  if (goodnightPatterns.some((r) => r.test(text))) data.goodnight[side] += 1;
  if (sorryPatterns.some((r) => r.test(text))) data.sorry[side] += 1;
}

const top = [...perDay.entries()].sort((a, b) => b[1] - a[1])[0];
if (top) data.busiestDay = { date: top[0], count: top[1] };
data.calls.totalMinutes = Math.round(data.calls.totalMinutes);
data.calls.longestMinutes = Math.round(data.calls.longestMinutes);
data.longestSilenceHours = Math.round(data.longestSilenceHours);
for (const side of ["him", "her"]) {
  data.avgWords[side] = data.messages[side] ? Math.round((wordSum[side] / data.messages[side]) * 10) / 10 : 0;
  const r = replies[side].sort((a, b) => a - b);
  data.replyMinutes[side] = r.length ? Math.round(r[Math.floor(r.length / 2)] * 10) / 10 : 0; // median
}
data.topEmojis = [...emojiCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([emoji, count]) => ({ emoji, count }));

const days = [...perDay.keys()].sort();
if (days.length) {
  data.firstDate = days[0];
  data.activeDays = days.length;
  const t = (k) => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));
  data.spanDays = Math.round((t(days[days.length - 1]) - t(days[0])) / 86_400_000) + 1;
  let run = 1;
  data.longestStreak = 1;
  for (let i = 1; i < days.length; i++) {
    run = t(days[i]) - t(days[i - 1]) === 86_400_000 ? run + 1 : 1;
    data.longestStreak = Math.max(data.longestStreak, run);
  }
}

// Optional: copy 2026 photos from Instaloader folders.
const img = /\.(jpe?g|png|webp)$/i;
function copyPhotos(dir, side) {
  if (!dir) return;
  const out = path.join(root, "public", "wrapped-photos", side);
  fs.mkdirSync(out, { recursive: true });
  const names = fs.readdirSync(dir).filter((n) => img.test(n)).sort();
  for (const n of names) {
    const dm = n.match(/^(\d{4})-\d{2}-\d{2}_/);
    const y = dm ? Number(dm[1]) : fs.statSync(path.join(dir, n)).mtime.getFullYear();
    if (y !== year) continue;
    fs.copyFileSync(path.join(dir, n), path.join(out, n));
    data.photos[side].push(`/wrapped-photos/${side}/${n}`);
  }
  console.log(`${side}: ${data.photos[side].length} photos copied`);
}
copyPhotos(flag("him-photos"), "him");
copyPhotos(flag("her-photos"), "her");

const target = flag("out", path.join(root, "src", "lib", "wrapped-data.json"));
fs.writeFileSync(target, JSON.stringify(data, null, 2) + "\n");
console.log("Wrote", target);
console.log(JSON.stringify({ ...data, photos: undefined }));
