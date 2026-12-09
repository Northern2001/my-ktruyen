import { wrappedNames, wrappedYear, type WrappedStats } from "@/lib/wrapped";

// Draws the closing summary onto a 1080x1920 canvas (story size) and shares it,
// falling back to a download where the Web Share API cannot send files.
export async function shareSummary(s: WrappedStats): Promise<"shared" | "downloaded"> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#ff5c9a");
  bg.addColorStop(0.55, "#8a1e52");
  bg.addColorStop(1, "#09060a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,.12)";
  for (let i = 0; i < 18; i++) {
    ctx.font = `${60 + (i % 4) * 30}px sans-serif`;
    ctx.fillText("♥", (i * 197) % W, (i * 331) % H);
  }

  const font = (w: number, px: number) => `${w} ${px}px "Geist Mono", ui-monospace, monospace`;
  ctx.fillStyle = "#fff";
  ctx.font = font(700, 40);
  ctx.fillText(`${wrappedNames.him} & ${wrappedNames.her}`.toUpperCase(), W / 2, 260);
  ctx.font = font(400, 34);
  ctx.fillStyle = "rgba(255,255,255,.8)";
  ctx.fillText(`WRAPPED ${wrappedYear}`, W / 2, 320);

  ctx.fillStyle = "#fff";
  ctx.font = font(700, 300);
  ctx.fillText(s.daysTogether.toLocaleString("vi-VN"), W / 2, 700);
  ctx.font = font(400, 56);
  ctx.fillText("ngày yêu nhau", W / 2, 780);

  const cells: [string, string][] = [
    [String(s.milestonesHit.length), "cột mốc"],
    [`${s.tree.flowers}/16`, "hoa nở"],
    [String(s.photos.count), "tấm ảnh"],
    [String(s.waitDays), "ngày chờ"],
  ];
  cells.forEach(([v, l], i) => {
    const x = 270 + (i % 2) * 540;
    const y = 1000 + Math.floor(i / 2) * 260;
    ctx.fillStyle = "rgba(0,0,0,.28)";
    ctx.beginPath();
    ctx.roundRect(x - 230, y - 120, 460, 220, 36);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = font(700, 96);
    ctx.fillText(v, x, y + 10);
    ctx.font = font(400, 36);
    ctx.fillStyle = "rgba(255,255,255,.75)";
    ctx.fillText(l, x, y + 70);
  });

  ctx.fillStyle = "#fff";
  ctx.font = font(400, 40);
  ctx.fillText("Hẹn gặp nhau 01.01.2027 ♥", W / 2, 1700);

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
