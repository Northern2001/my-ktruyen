"use client";

import { Inter } from "next/font/google";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode, type PointerEvent as ReactPointerEvent } from "react";
import { startOfDay } from "@/lib/countdown";
import { sitePath } from "@/lib/site-path";
import {
  computeStats,
  wrappedAwards,
  wrappedFacts,
  wrappedNames,
  wrappedSongs,
  wrappedWeather,
  wrappedYear,
  type WrappedStats,
} from "@/lib/wrapped";
import { shareSummary } from "./shareCard";
import styles from "./Wrapped.module.css";

// Spotify Wrapped uses a heavy geometric sans; Inter Black is the closest free match.
const font = Inter({ subsets: ["latin", "vietnamese"], weight: ["500", "700", "900"], display: "swap", variable: "--font-wrapped" });

const SLIDE_MS = 7000;
const fmt = (n: number) => n.toLocaleString("vi-VN");
const weatherLabel: Record<string, string> = { clear: "Nắng", cloudy: "Nhiều mây", rain: "Mưa", wind: "Gió", storm: "Bão", snow: "Tuyết" };
const weatherIcon: Record<string, string> = { clear: "☀️", cloudy: "☁️", rain: "🌧️", wind: "🌬️", storm: "⛈️", snow: "❄️" };

// Counts up from 0 with an ease-out curve every time the slide mounts.
function useCountUp(target: number, ms = 1600) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return value;
}

function Num({ value }: { value: number }) {
  const v = useCountUp(value);
  return <>{fmt(v)}</>;
}

const Demo = ({ on }: { on: boolean }) => (on ? <span className={styles.demo}>SỐ LIỆU MẪU</span> : null);

// Big flat shapes that pop in and slowly spin behind the text, the signature Wrapped look.
type Shape = { t: "circle" | "ring" | "burst" | "bar" | "pill"; x: number; y: number; s: number; c: 1 | 2 | 3; r?: number; d?: number; spin?: number };
const burstPoints = Array.from({ length: 32 }, (_, i) => {
  const a = (Math.PI * 2 * i) / 32;
  const r = i % 2 ? 38 : 50;
  return `${50 + r * Math.cos(a)}% ${50 + r * Math.sin(a)}%`;
}).join(",");

function Deco({ items }: { items: Shape[] }) {
  return (
    <div className={styles.deco} aria-hidden>
      {items.map((it, i) => (
        <span
          key={i}
          className={`${styles.shape} ${styles[it.t]}`}
          style={{
            left: `${it.x}%`, top: `${it.y}%`, "--s": `${it.s}cqw`, "--c": `var(--c${it.c})`, "--r": `${it.r ?? 0}deg`,
            "--d": `${(it.d ?? 0) * 120}ms`, "--spin": `${it.spin ?? 40}s`, ...(it.t === "burst" ? { clipPath: `polygon(${burstPoints})` } : {}),
          } as CSSProperties}
        />
      ))}
    </div>
  );
}

const st = (i: number) => ({ "--i": i }) as CSSProperties;

type Slide = { id: string; tone: string; render: () => ReactNode };

function buildSlides(s: WrappedStats): Slide[] {
  const { him, her } = wrappedNames;
  const maxWeather = Math.max(...Object.values(wrappedWeather.days));
  const weatherRows = Object.entries(wrappedWeather.days).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const photoCards = s.photos.mosaic.slice(2, 5);
  const sticker = ["c1", "c2", "c3"];

  return [
    {
      id: "intro",
      tone: "hot",
      render: () => (
        <>
          <Deco items={[{ t: "burst", x: 70, y: 6, s: 80, c: 1, spin: 50 }, { t: "circle", x: -16, y: 70, s: 70, c: 2, d: 2 }, { t: "ring", x: 62, y: 66, s: 48, c: 3, d: 3, spin: 60 }]} />
          <div className={styles.copy}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>{him} &amp; {her}</p>
            <h1 className={`${styles.huge} ${styles.rise}`} style={st(1)}>Wrapped<br />{wrappedYear}</h1>
            <p className={`${styles.small} ${styles.rise}`} style={st(3)}>Một năm của hai đứa mình. Chạm để bắt đầu.</p>
          </div>
        </>
      ),
    },
    {
      id: "days",
      tone: "ink",
      render: () => (
        <>
          <Deco items={[{ t: "ring", x: 10, y: 22, s: 95, c: 2, spin: 70 }, { t: "circle", x: 70, y: -8, s: 46, c: 1, d: 2 }, { t: "burst", x: -20, y: 78, s: 54, c: 2, d: 3 }]} />
          <div className={styles.copy}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>Năm nay mình đã yêu nhau</p>
            <div className={`${styles.giant} ${styles.rise}`} style={{ ...st(1), color: "var(--c1)" }}><Num value={s.daysTogether} /></div>
            <h2 className={`${styles.huge} ${styles.rise}`} style={st(2)}>ngày.</h2>
            <p className={`${styles.small} ${styles.rise}`} style={st(4)}>Tính từ 11.07.{wrappedYear}, tức là khoảng <b>{fmt(s.daysTogether * 24)}</b> giờ có em trong đời anh.</p>
          </div>
        </>
      ),
    },
    {
      id: "milestones",
      tone: "blush",
      render: () => (
        <>
          <Deco items={[{ t: "circle", x: 55, y: -10, s: 70, c: 1 }, { t: "burst", x: -25, y: 62, s: 70, c: 3, d: 2 }]} />
          <div className={styles.copy}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>Những cột mốc</p>
            <h2 className={`${styles.huge} ${styles.rise}`} style={st(1)}>Mình đã đi qua <span className={styles.hl}><Num value={s.milestonesHit.length} /></span> mốc</h2>
            <div className={styles.stickers}>
              {s.milestonesHit.map((m, i) => (
                <span key={m} className={`${styles.sticker} ${styles[sticker[i % 3]]}`} style={{ ...st(i + 3), "--r": `${((i * 7) % 11) - 5}deg` } as CSSProperties}>{m} ngày</span>
              ))}
            </div>
            {s.nextMilestone && <p className={`${styles.small} ${styles.rise}`} style={st(9)}>Mốc tiếp theo: <b>{s.nextMilestone.days} ngày</b>, còn {s.nextMilestone.left} ngày nữa.</p>}
          </div>
        </>
      ),
    },
    {
      id: "tree",
      tone: "wine",
      render: () => (
        <>
          <Deco items={[{ t: "ring", x: 12, y: 8, s: 76, c: 1, spin: 80 }, { t: "ring", x: 24, y: 17, s: 52, c: 2, d: 1, spin: 60 }, { t: "circle", x: 38, y: 26, s: 24, c: 1, d: 2 }]} />
          <div className={styles.treeEmoji} aria-hidden>🌳</div>
          <div className={`${styles.copy} ${styles.low}`}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>Cây tình yêu của mình đang ở giai đoạn</p>
            <h2 className={`${styles.huge} ${styles.rise}`} style={st(1)}>{s.tree.stage}.</h2>
            <div className={`${styles.trio} ${styles.rise}`} style={st(3)}>
              <div><b><Num value={s.tree.flowers} />/16</b><span>hoa nở</span></div>
              <div><b><Num value={s.tree.layers} /></b><span>tầng cành</span></div>
              <div><b><Num value={s.tree.step} /></b><span>lần lớn</span></div>
            </div>
          </div>
        </>
      ),
    },
    {
      id: "wait",
      tone: "hot",
      render: () => (
        <>
          <Deco items={[{ t: "burst", x: -22, y: -6, s: 70, c: 3, spin: 55 }, { t: "circle", x: 66, y: 74, s: 52, c: 1, d: 2 }]} />
          <div className={styles.copy}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>Xa nhau nhưng không xa</p>
            <div className={`${styles.giant} ${styles.rise}`} style={st(1)}><Num value={s.waitDays} /></div>
            <h2 className={`${styles.huge} ${styles.rise}`} style={st(2)}>ngày chờ nhau.</h2>
            <div className={styles.track} style={st(3)}>
              <i style={{ "--w": `${(s.waitDays / s.waitTotal) * 100}%` } as CSSProperties}><em>✈︎</em></i>
            </div>
            <p className={`${styles.small} ${styles.rise}`} style={st(5)}>{s.waitDays}/{s.waitTotal} ngày đếm ngược đến 01.01.2027. Mỗi ngày là một tấm ảnh.</p>
          </div>
        </>
      ),
    },
    {
      id: "photos",
      tone: "rose",
      render: () => (
        <>
          <Deco items={[{ t: "circle", x: 50, y: 44, s: 78, c: 1 }, { t: "burst", x: 66, y: -12, s: 50, c: 3, d: 2 }]} />
          <div className={styles.polaroids} aria-hidden>
            {photoCards.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} src={sitePath(src)} alt="" style={{ "--r": `${[-9, 6, -3][i]}deg`, "--x": `${[0, 20, 6][i]}cqw`, "--y": `${[0, 10, 26][i]}cqw`, ...st(i + 3) } as CSSProperties} />
            ))}
          </div>
          <div className={styles.copy}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>Ký ức của mình có</p>
            <div className={`${styles.giant} ${styles.rise}`} style={st(1)}><Num value={s.photos.count} /></div>
            <h2 className={`${styles.huge} ${styles.rise}`} style={st(2)}>tấm ảnh<br />&amp; {s.photos.videos} video.</h2>
            {s.photos.busiestMonth && <p className={`${styles.small} ${styles.rise}`} style={st(4)}>Nhiều nhất vào <b>{s.photos.busiestMonth}</b> ({s.photos.busiestCount} khoảnh khắc).</p>}
          </div>
        </>
      ),
    },
    {
      id: "mosaic",
      tone: "ink",
      render: () => (
        <>
          <Deco items={[{ t: "burst", x: 60, y: -14, s: 70, c: 2, spin: 60 }, { t: "circle", x: -20, y: 80, s: 60, c: 1, d: 2 }]} />
          <div className={styles.copy}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>Những khoảnh khắc đáng nhớ</p>
            <div className={styles.mosaic}>
              {s.photos.mosaic.slice(0, 16).map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={sitePath(src)} alt="" loading="lazy" style={{ "--r": `${((i * 5) % 7) - 3}deg`, "--i": i } as CSSProperties} />
              ))}
            </div>
          </div>
        </>
      ),
    },
    {
      id: "songs",
      tone: "blush",
      render: () => (
        <>
          <Deco items={[{ t: "circle", x: 60, y: -12, s: 64, c: 1 }, { t: "ring", x: -22, y: 72, s: 66, c: 2, spin: 70 }]} />
          <div className={styles.copy}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>Nhạc của mình <Demo on={wrappedSongs.placeholder} /></p>
            <h2 className={`${styles.big} ${styles.rise}`} style={st(1)}>Top bài hát<br />năm nay</h2>
            <ol className={styles.songs}>
              {wrappedSongs.tracks.map((t, i) => (
                <li key={t.title} style={st(i + 2)} className={i === 0 ? styles.first : ""}>
                  <span className={styles.rank}>{i + 1}</span>
                  <span className={styles.art} style={{ "--g": i % 2 ? "var(--c2)" : "var(--c1)" } as CSSProperties}>{t.title[0]}</span>
                  <span className={styles.songName}><b>{t.title}</b><small>{t.artist} · {t.plays} lượt</small></span>
                </li>
              ))}
            </ol>
          </div>
        </>
      ),
    },
    {
      id: "facts",
      tone: "hot",
      render: () => (
        <>
          <Deco items={[{ t: "burst", x: 62, y: 60, s: 74, c: 3, spin: 45 }, { t: "circle", x: -18, y: -8, s: 46, c: 2, d: 2 }]} />
          <div className={styles.copy}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>Mình đã nhắn cho nhau <Demo on={wrappedFacts.placeholder} /></p>
            <div className={`${styles.giant} ${styles.giantSm} ${styles.rise}`} style={st(1)}><Num value={wrappedFacts.messages} /></div>
            <h2 className={`${styles.huge} ${styles.rise}`} style={st(2)}>tin nhắn.</h2>
            <div className={`${styles.trio} ${styles.rise}`} style={st(3)}>
              <div><b><Num value={wrappedFacts.callHours} /></b><span>giờ gọi video</span></div>
              <div><b><Num value={wrappedFacts.goodMorning} /></b><span>chào sáng</span></div>
              <div><b><Num value={wrappedFacts.kmApart} /></b><span>km xa nhau</span></div>
            </div>
            <p className={`${styles.small} ${styles.rise}`} style={st(5)}>Câu nói nhiều nhất: “<b>{wrappedFacts.firstSay}</b>” ({fmt(wrappedFacts.firstSayCount)} lần)</p>
          </div>
        </>
      ),
    },
    {
      id: "weather",
      tone: "wine",
      render: () => (
        <>
          <Deco items={[{ t: "circle", x: 56, y: -14, s: 66, c: 1 }, { t: "burst", x: -24, y: 74, s: 60, c: 2, d: 2 }]} />
          <div className={styles.copy}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>Bầu trời khu vườn <Demo on={wrappedWeather.placeholder} /></p>
            <h2 className={`${styles.huge} ${styles.rise}`} style={st(1)}>Mình hợp<br />nhất với {wrappedWeather.favourite.toLowerCase()}.</h2>
            <div className={styles.hbars}>
              {weatherRows.map(([k, n], i) => (
                <div key={k} style={st(i + 2)}>
                  <span>{weatherIcon[k]} {weatherLabel[k]}</span>
                  <i style={{ "--w": `${Math.max(14, (n / maxWeather) * 100)}%`, "--d": `${i * 100}ms` } as CSSProperties}><b>{n} ngày</b></i>
                </div>
              ))}
            </div>
          </div>
        </>
      ),
    },
    {
      id: "awards",
      tone: "rose",
      render: () => (
        <>
          <Deco items={[{ t: "burst", x: 64, y: -10, s: 58, c: 3, spin: 50 }, { t: "circle", x: -20, y: 76, s: 50, c: 1, d: 2 }]} />
          <div className={styles.copy}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>Giải thưởng của mình <Demo on={wrappedAwards.placeholder} /></p>
            <div className={styles.awards}>
              {wrappedAwards.items.map((a, i) => (
                <div key={a.title} className={styles.award} style={{ ...st(i + 1), "--r": `${[-2.5, 2, -1.5, 2.5][i % 4]}deg` } as CSSProperties}>
                  <span className={styles.awardIcon}>{a.icon}</span>
                  <span><small>{a.title}</small><b>{a.who}</b><em>{a.note}</em></span>
                </div>
              ))}
            </div>
          </div>
        </>
      ),
    },
    { id: "summary", tone: "hot", render: () => null },
  ];
}

function SummaryCard({ s, onShare, status }: { s: WrappedStats; onShare: () => void; status: string }) {
  return (
    <>
      <Deco items={[{ t: "burst", x: 66, y: -6, s: 50, c: 3, spin: 50 }, { t: "circle", x: -14, y: 84, s: 44, c: 2, d: 2 }]} />
      <div className={styles.copy}>
        <div className={`${styles.card} ${styles.pop}`}>
          <p className={styles.cardTop}><b>Wrapped</b> {wrappedYear}<span>{wrappedNames.him} &amp; {wrappedNames.her}</span></p>
          <div className={styles.cardCols}>
            <div>
              <small>Bài hát</small>
              <ol>{wrappedSongs.tracks.slice(0, 4).map((t, i) => <li key={t.title}><i>{i + 1}</i>{t.title}</li>)}</ol>
            </div>
            <div>
              <small>Cột mốc</small>
              <ol>{s.milestonesHit.slice(-4).reverse().map((m, i) => <li key={m}><i>{i + 1}</i>{m} ngày</li>)}</ol>
            </div>
          </div>
          <div className={styles.cardStats}>
            <div><small>Ngày yêu</small><b>{fmt(s.daysTogether)}</b></div>
            <div><small>Tấm ảnh</small><b>{s.photos.count}</b></div>
            <div><small>Hoa nở</small><b>{s.tree.flowers}/16</b></div>
            <div><small>Ngày chờ</small><b>{s.waitDays}</b></div>
          </div>
          <p className={styles.cardFoot}>Hẹn gặp nhau 01.01.2027 ♥</p>
        </div>
        <button type="button" className={styles.shareBtn} onClick={onShare}>{status || "Chia sẻ"}</button>
      </div>
    </>
  );
}

const subscribeNone = () => () => {};

export function Wrapped() {
  const router = useRouter();
  // Today's date as a number: null on the server (and first client render) so the static page never mismatches.
  const todayKey = useSyncExternalStore(subscribeNone, () => startOfDay(new Date()), () => null);
  const stats = useMemo(() => (todayKey === null ? null : computeStats(todayKey)), [todayKey]);
  const slides = useMemo(() => (stats ? buildSlides(stats) : []), [stats]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [shareStatus, setShareStatus] = useState("");
  const press = useRef<{ x: number; y: number; held: boolean } | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const count = slides.length;
  const next = useCallback(() => setIndex((i) => Math.min(count - 1, i + 1)), [count]);
  const prev = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);
  const close = useCallback(() => router.push("/countdown/"), [router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [next, prev, close]);

  if (!stats || count === 0) return <div className={`${styles.root} ${font.variable}`} />;

  const slide = slides[index];
  const last = index === count - 1;

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    press.current = { x: e.clientX, y: e.clientY, held: false };
    holdTimer.current = setTimeout(() => {
      if (press.current) press.current.held = true;
      setPaused(true);
    }, 220);
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = press.current;
    press.current = null;
    if (holdTimer.current) clearTimeout(holdTimer.current);
    setPaused(false);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) next();
      else prev();
    } else if (!p.held) {
      const w = e.currentTarget.querySelector("[data-frame]")?.getBoundingClientRect() ?? e.currentTarget.getBoundingClientRect();
      if (e.clientX - w.left < w.width * 0.35) prev();
      else next();
    }
  };
  const onCancel = () => {
    press.current = null;
    if (holdTimer.current) clearTimeout(holdTimer.current);
    setPaused(false);
  };

  const onShare = async () => {
    setShareStatus("Đang tạo thẻ…");
    try {
      const result = await shareSummary(stats);
      setShareStatus(result === "shared" ? "Đã chia sẻ ♥" : "Đã tải ảnh về máy ♥");
    } catch {
      setShareStatus("Không chia sẻ được, thử lại nhé");
    }
    setTimeout(() => setShareStatus(""), 2500);
  };

  return (
    <div className={`${styles.root} ${font.variable}`} onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={onCancel} onPointerLeave={onCancel}>
      <div className={`${styles.frame} ${styles[slide.tone]}`} data-frame>
        <div className={styles.progress} aria-hidden>
          {slides.map((sl, i) => (
            <span key={sl.id} className={styles.seg}>
              <i
                className={`${i < index || (i === index && last) ? styles.full : ""} ${i === index && !last ? styles.run : ""}`}
                style={{ animationDuration: `${SLIDE_MS}ms`, animationPlayState: paused ? "paused" : "running" }}
                onAnimationEnd={i === index ? next : undefined}
              />
            </span>
          ))}
        </div>

        <header className={styles.top}>
          <span className={styles.brand}><i>♥</i> Wrapped {wrappedYear}</span>
          <button type="button" className={styles.close} onClick={close} aria-label="Đóng">✕</button>
        </header>

        <section className={styles.stage} key={slide.id} aria-live="polite" aria-label={`Trang ${index + 1} trên ${count}`}>
          {slide.id === "summary" ? <SummaryCard s={stats} onShare={onShare} status={shareStatus} /> : slide.render()}
        </section>
      </div>

      <nav className={styles.navBtns}>
        <button type="button" onClick={prev} disabled={index === 0} aria-label="Trang trước">‹</button>
        <button type="button" onClick={next} disabled={last} aria-label="Trang sau">›</button>
      </nav>
    </div>
  );
}
