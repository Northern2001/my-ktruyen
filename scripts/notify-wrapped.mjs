// Báo lên Discord khi Wrapped được cập nhật (chạy từ .github/workflows/notify-wrapped.yml).
// Dùng: DISCORD_WEBHOOK_URL=... node scripts/notify-wrapped.mjs
import { execFileSync } from "node:child_process";

const webhook = process.env.DISCORD_WEBHOOK_URL;
if (!webhook) {
  console.error("Thiếu DISCORD_WEBHOOK_URL");
  process.exit(1);
}
const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://northern2001.github.io/my-ktruyen";
let commit = "";
try {
  commit = execFileSync("git", ["log", "-1", "--pretty=format:%h %s"], { encoding: "utf8" }).trim();
} catch {}

const res = await fetch(webhook, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    embeds: [{
      title: "🎞️ Wrapped 2026 vừa được làm mới",
      url: `${site}/wrapped/`,
      description: "Số liệu thật từ tin nhắn Instagram của hai đứa, cùng các slide mới (chuỗi ngày nhắn, giờ vàng, ai nhắn trước, tốc độ rep, tin thoại).\n\nMở xem: " + `${site}/wrapped/`,
      color: 0xff4fa3,
      ...(commit ? { footer: { text: commit } } : {}),
      timestamp: new Date().toISOString(),
    }],
  }),
});
if (!res.ok) {
  console.error("Discord trả lỗi", res.status, await res.text());
  process.exit(1);
}
console.log("Đã báo Wrapped lên Discord.");
