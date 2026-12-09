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
  photos: { him: [], her: [], together: [] },
};
const perDay = new Map();

for (const f of files) {
  const json = JSON.parse(fs.readFileSync(path.join(chatDir, f), "utf8"));
  for (const m of json.messages ?? []) {
    const d = new Date(m.timestamp_ms);
    if (d.getFullYear() !== year) continue;
    const side = who(fix(m.sender_name ?? ""));
    if (!side) continue;

    if (typeof m.call_duration === "number") {
      data.calls[side] += 1;
      const min = m.call_duration / 60;
      data.calls.totalMinutes += min;
      data.calls.longestMinutes = Math.max(data.calls.longestMinutes, min);
      continue;
    }
    data.messages[side] += 1;
    data.perMonth[d.getMonth()] += 1;
    const dayKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    perDay.set(dayKey, (perDay.get(dayKey) ?? 0) + 1);
    if (d.getHours() < 5) data.nightOwl[side] += 1;
    data.photosSent[side] += (m.photos?.length ?? 0);

    const text = fold(fix(m.content ?? ""));
    if (!text) continue;
    if (missPatterns.some((r) => r.test(text))) data.nho[side] += 1;
    if (lovePatterns.some((r) => r.test(text))) data.yeu[side] += 1;
  }
}

const top = [...perDay.entries()].sort((a, b) => b[1] - a[1])[0];
if (top) data.busiestDay = { date: top[0], count: top[1] };
data.calls.totalMinutes = Math.round(data.calls.totalMinutes);
data.calls.longestMinutes = Math.round(data.calls.longestMinutes);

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
console.log(JSON.stringify({ messages: data.messages, nho: data.nho, yeu: data.yeu, calls: data.calls }, null, 2));
