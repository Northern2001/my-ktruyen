import { sitePath } from "@/lib/site-path";
import { duel, wrappedData, wrappedNames, wrappedYear, type WrappedStats } from "@/lib/wrapped";

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = sitePath(src);
  });

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, r: number) {
  const scale = Math.max(w / img.width, h / img.height);
  const sw = w / scale;
  const sh = h / scale;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.clip();
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
  ctx.restore();
}

// Draws the closing summary onto a 1080x1920 canvas (story size) in the site's pink/black look
// and shares it, falling back to a download where the Web Share API cannot send files.
export async function shareSummary(s: WrappedStats): Promise<"shared" | "downloaded"> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  const d = wrappedData;
  const family = '"Geist Mono", ui-monospace, monospace';
  const font = (w: number, px: number) => `${w} ${px}px ${family}`;
  await document.fonts?.load(font(300, 100)).catch(() => undefined);

  ctx.fillStyle = "#09060a";
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, 0, 0, W / 2, 0, 1100);
  glow.addColorStop(0, "rgba(176,33,95,.6)");
  glow.addColorStop(1, "rgba(9,6,10,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // three photos across the top
  const photos = await Promise.all([2, 5, 8].map((n) => loadImage(s.photos.all[n % s.photos.all.length]).catch(() => null)));
  photos.forEach((img, i) => img && drawCover(ctx, img, 60 + i * 320, 200, 300, 400, 28));

  ctx.textAlign = "center";
  ctx.fillStyle = "#ff5c9a";
  ctx.font = font(400, 34);
  ctx.fillText(`${wrappedNames.him} & ${wrappedNames.her}  ·  WRAPPED ${wrappedYear}`.toUpperCase(), W / 2, 130);

  const grad = ctx.createLinearGradient(0, 650, 0, 880);
  grad.addColorStop(0, "#ffb3d1");
  grad.addColorStop(1, "#ff5c9a");
  ctx.fillStyle = grad;
  ctx.font = font(300, 250);
  ctx.fillText(s.daysTogether.toLocaleString("vi-VN"), W / 2, 860);
  ctx.fillStyle = "rgba(251,238,242,.7)";
  ctx.font = font(400, 44);
  ctx.fillText("ngày yêu nhau", W / 2, 930);

  const winnerName = (p: { him: number; her: number }) => {
    const w = duel(p).winner;
    return w ? wrappedNames[w] : "Hòa";
  };
  const cells: [string, string][] = [
    ["Nhắn nhiều nhất", winnerName(d.messages)],
    ["Nhớ nhiều nhất", winnerName(d.nho)],
    ["Yêu nhiều nhất", winnerName(d.yeu)],
    ["Gọi nhiều nhất", winnerName(d.calls)],
  ];
  cells.forEach(([label, who], i) => {
    const x = 60 + (i % 2) * 480;
    const y = 1010 + Math.floor(i / 2) * 190;
    ctx.fillStyle = "rgba(251,238,242,.07)";
    ctx.strokeStyle = "rgba(255,92,154,.6)";
    ctx.beginPath();
    ctx.roundRect(x, y, 460, 160, 30);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(251,238,242,.65)";
    ctx.font = font(400, 28);
    ctx.fillText(label.toUpperCase(), x + 32, y + 56);
    ctx.fillStyle = "#ffb3d1";
    ctx.font = font(700, 58);
    ctx.fillText(who, x + 32, y + 126);
  });

  const totals: [string, string][] = [
    ["tin nhắn", (d.messages.him + d.messages.her).toLocaleString("vi-VN")],
    ["cuộc gọi", String(d.calls.him + d.calls.her)],
    ["tấm ảnh", String(s.photos.count)],
  ];
  totals.forEach(([label, v], i) => {
    const x = 60 + i * 330 + 150;
    ctx.textAlign = "center";
    ctx.fillStyle = "#fbeef2";
    ctx.font = font(700, 64);
    ctx.fillText(v, x, 1500);
    ctx.fillStyle = "rgba(251,238,242,.6)";
    ctx.font = font(400, 30);
    ctx.fillText(label, x, 1550);
  });

  ctx.textAlign = "center";
  ctx.fillStyle = "#ff5c9a";
  ctx.font = font(400, 38);
  ctx.fillText("Hẹn gặp nhau 01.01.2027 ♥", W / 2, 1760);
  if (d.placeholder) {
    ctx.fillStyle = "rgba(251,238,242,.45)";
    ctx.font = font(400, 26);
    ctx.fillText("số liệu mẫu", W / 2, 1820);
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("no blob");
  const file = new File([blob], `wrapped-${wrappedYear}.png`, { type: "image/png" });

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: `Wrapped ${wrappedYear}` });
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "shared";
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  URL.revokeObjectURL(url);
  return "downloaded";
}
