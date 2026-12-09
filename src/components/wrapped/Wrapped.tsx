"use client";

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

function Num({ value, suffix = "" }: { value: number; suffix?: string }) {
  const v = useCountUp(value);
  return <>{fmt(v)}{suffix}</>;
}

const Demo = ({ on }: { on: boolean }) => (on ? <span className={styles.demo}>SỐ LIỆU MẪU</span> : null);

type Slide = { id: string; tone: string; render: () => ReactNode };

function buildSlides(s: WrappedStats): Slide[] {
  const { him, her } = wrappedNames;
  const bars = Object.entries(wrappedWeather.days);
  const maxWeather = Math.max(...bars.map(([, n]) => n));

  return [
    {
      id: "intro",
      tone: "pink",
      render: () => (
        <>
          <p className={`${styles.kicker} ${styles.rise}`}>{him} &amp; {her}</p>
          <h1 className={`${styles.mega} ${styles.pop}`}>Wrapped<br />{wrappedYear}</h1>
          <p className={`${styles.lead} ${styles.rise}`} style={{ "--i": 3 } as CSSProperties}>Một năm của hai đứa mình, kể lại từng chút. Chạm để đi tiếp ♥</p>
        </>
      ),
    },
    {
      id: "days",
      tone: "black",
      render: () => (
        <>
          <p className={`${styles.kicker} ${styles.rise}`}>Năm nay mình đã có</p>
          <div className={`${styles.giant} ${styles.glow}`}><Num value={s.daysTogether} /></div>
          <p className={`${styles.title} ${styles.rise}`} style={{ "--i": 2 } as CSSProperties}>ngày yêu nhau</p>
          <p className={`${styles.lead} ${styles.rise}`} style={{ "--i": 4 } as CSSProperties}>Tính từ 11.07.{wrappedYear}, tức là khoảng <b>{fmt(s.daysTogether * 24)}</b> giờ có em trong đời anh.</p>
        </>
      ),
    },
    {
      id: "milestones",
      tone: "wine",
      render: () => (
        <>
          <p className={`${styles.kicker} ${styles.rise}`}>Những cột mốc</p>
          <h2 className={`${styles.title} ${styles.rise}`}>Mình đã đi qua {s.milestonesHit.length} mốc</h2>
          <ul className={styles.chips}>
            {s.milestonesHit.map((m, i) => (
              <li key={m} className={styles.chip} style={{ "--i": i + 2 } as CSSProperties}>🎉 {m} ngày</li>
            ))}
          </ul>
          {s.nextMilestone && (
            <p className={`${styles.lead} ${styles.rise}`} style={{ "--i": 9 } as CSSProperties}>Mốc tiếp theo: <b>{s.nextMilestone.days} ngày</b>, còn {s.nextMilestone.left} ngày nữa.</p>
          )}
        </>
      ),
    },
    {
      id: "tree",
      tone: "black",
      render: () => (
        <>
          <p className={`${styles.kicker} ${styles.rise}`}>Cây tình yêu</p>
          <div className={styles.treeEmoji} aria-hidden>🌳</div>
          <h2 className={`${styles.title} ${styles.rise}`}>Giai đoạn “{s.tree.stage}”</h2>
          <div className={styles.stats3}>
            <div><b><Num value={s.tree.flowers} />/16</b><span>hoa đã nở</span></div>
            <div><b><Num value={s.tree.layers} /></b><span>tầng cành</span></div>
            <div><b><Num value={s.tree.step} /></b><span>lần lớn thêm</span></div>
          </div>
          <p className={`${styles.lead} ${styles.rise}`} style={{ "--i": 5 } as CSSProperties}>Cứ 3 ngày yêu, cây lại lớn thêm một chút.</p>
        </>
      ),
    },
    {
      id: "wait",
      tone: "pink",
      render: () => (
        <>
          <p className={`${styles.kicker} ${styles.rise}`}>Khoảng cách</p>
          <div className={styles.giant}><Num value={s.waitDays} /></div>
          <p className={`${styles.title} ${styles.rise}`} style={{ "--i": 2 } as CSSProperties}>ngày chờ nhau</p>
          <div className={styles.plane} aria-hidden>✈︎</div>
          <p className={`${styles.lead} ${styles.rise}`} style={{ "--i": 4 } as CSSProperties}>
            Đã qua {s.waitDays}/{s.waitTotal} ngày đếm ngược đến 01.01.2027. Mỗi ngày là một tấm ảnh.
          </p>
        </>
      ),
    },
    {
      id: "photos",
      tone: "black",
      render: () => (
        <>
          <p className={`${styles.kicker} ${styles.rise}`}>Ký ức</p>
          <div className={`${styles.giant} ${styles.glow}`}><Num value={s.photos.count} /></div>
          <p className={`${styles.title} ${styles.rise}`} style={{ "--i": 2 } as CSSProperties}>tấm ảnh &amp; {s.photos.videos} video</p>
          {s.photos.busiestMonth && (
            <p className={`${styles.lead} ${styles.rise}`} style={{ "--i": 4 } as CSSProperties}>
              Tháng nhiều ký ức nhất: <b>{s.photos.busiestMonth}</b> ({s.photos.busiestCount} khoảnh khắc).
            </p>
          )}
        </>
      ),
    },
    {
      id: "mosaic",
      tone: "wine",
      render: () => (
        <>
          <p className={`${styles.kicker} ${styles.rise}`}>Những khoảnh khắc</p>
          <div className={styles.mosaic}>
            {s.photos.mosaic.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} src={sitePath(src)} alt="" loading="lazy" style={{ "--i": i } as CSSProperties} />
            ))}
          </div>
        </>
      ),
    },
    {
      id: "songs",
      tone: "pink",
      render: () => (
        <>
          <p className={`${styles.kicker} ${styles.rise}`}>Nhạc của mình <Demo on={wrappedSongs.placeholder} /></p>
          <h2 className={`${styles.title} ${styles.rise}`}>Top bài hát năm nay</h2>
          <ol className={styles.songs}>
            {wrappedSongs.tracks.map((t, i) => (
              <li key={t.title} style={{ "--i": i + 1 } as CSSProperties}>
                <span className={styles.rank}>{i + 1}</span>
                <span className={styles.songName}><b>{t.title}</b><small>{t.artist}</small></span>
                <span className={styles.plays}>{t.plays} lượt</span>
              </li>
            ))}
          </ol>
        </>
      ),
    },
    {
      id: "facts",
      tone: "black",
      render: () => (
        <>
          <p className={`${styles.kicker} ${styles.rise}`}>Nói chuyện <Demo on={wrappedFacts.placeholder} /></p>
          <div className={`${styles.giant} ${styles.glow}`}><Num value={wrappedFacts.messages} /></div>
          <p className={`${styles.title} ${styles.rise}`} style={{ "--i": 2 } as CSSProperties}>tin nhắn cho nhau</p>
          <div className={styles.stats3}>
            <div><b><Num value={wrappedFacts.callHours} /></b><span>giờ gọi video</span></div>
            <div><b><Num value={wrappedFacts.goodMorning} /></b><span>lần chào buổi sáng</span></div>
            <div><b><Num value={wrappedFacts.kmApart} /></b><span>km xa nhau</span></div>
          </div>
          <p className={`${styles.lead} ${styles.rise}`} style={{ "--i": 6 } as CSSProperties}>Câu nói nhiều nhất: “<b>{wrappedFacts.firstSay}</b>” ({fmt(wrappedFacts.firstSayCount)} lần)</p>
        </>
      ),
    },
    {
      id: "weather",
      tone: "wine",
      render: () => (
        <>
          <p className={`${styles.kicker} ${styles.rise}`}>Bầu trời khu vườn <Demo on={wrappedWeather.placeholder} /></p>
          <h2 className={`${styles.title} ${styles.rise}`}>Thời tiết yêu thích: {wrappedWeather.favourite}</h2>
          <div className={styles.bars}>
            {bars.map(([k, n], i) => (
              <div key={k} className={styles.bar} style={{ "--i": i, "--h": `${Math.max(8, (n / maxWeather) * 100)}%` } as CSSProperties}>
                <i />
                <b>{n}</b>
                <span>{weatherIcon[k]}</span>
                <small>{weatherLabel[k]}</small>
              </div>
            ))}
          </div>
        </>
      ),
    },
    {
      id: "awards",
      tone: "pink",
      render: () => (
        <>
          <p className={`${styles.kicker} ${styles.rise}`}>Giải thưởng của mình <Demo on={wrappedAwards.placeholder} /></p>
          <ul className={styles.awards}>
            {wrappedAwards.items.map((a, i) => (
              <li key={a.title} style={{ "--i": i + 1 } as CSSProperties}>
                <span className={styles.awardIcon}>{a.icon}</span>
                <span><small>{a.title}</small><b>{a.who}</b><em>{a.note}</em></span>
              </li>
            ))}
          </ul>
        </>
      ),
    },
    {
      id: "summary",
      tone: "night",
      render: () => null, // rendered by SummaryCard, which needs the share handler
    },
  ];
}

function SummaryCard({ s, onShare, status }: { s: WrappedStats; onShare: () => void; status: string }) {
  const { him, her } = wrappedNames;
  return (
    <>
      <div className={`${styles.cardWrap} ${styles.pop}`}>
        <p className={styles.cardTop}>{him} &amp; {her} · WRAPPED {wrappedYear}</p>
        <div className={styles.cardBig}>{fmt(s.daysTogether)}<small>ngày yêu</small></div>
        <div className={styles.cardGrid}>
          <div><b>{s.milestonesHit.length}</b><span>cột mốc</span></div>
          <div><b>{s.tree.flowers}/16</b><span>hoa nở</span></div>
          <div><b>{s.photos.count}</b><span>tấm ảnh</span></div>
          <div><b>{s.waitDays}</b><span>ngày chờ</span></div>
        </div>
        <p className={styles.cardQuote}>“{s.letterLine}”</p>
        <p className={styles.cardFoot}>Hẹn gặp nhau 01.01.2027 ♥</p>
      </div>
      <button type="button" className={styles.shareBtn} onClick={onShare}>
        {status || "Chia sẻ thẻ tổng kết"}
      </button>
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
  const press = useRef<{ x: number; y: number; t: number; held: boolean } | null>(null);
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

  if (!stats || count === 0) return <div className={`${styles.root} ${styles.pink}`} />;

  const slide = slides[index];
  const last = index === count - 1;

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    press.current = { x: e.clientX, y: e.clientY, t: Date.now(), held: false };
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
      const w = e.currentTarget.getBoundingClientRect();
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
    <div
      className={`${styles.root} ${styles[slide.tone]}`}
      onPointerDown={onDown}
      onPointerUp={onUp}
      onPointerCancel={onCancel}
      onPointerLeave={onCancel}
    >
      <div className={styles.bg} aria-hidden>
        <i /><i /><i />
      </div>

      <div className={styles.progress} aria-hidden>
        {slides.map((sl, i) => (
          <span key={sl.id} className={styles.seg}>
            <i
              className={`${i < index ? styles.full : ""} ${i === index && !last ? styles.run : ""} ${i === index && last ? styles.full : ""}`}
              style={{ animationDuration: `${SLIDE_MS}ms`, animationPlayState: paused ? "paused" : "running" }}
              onAnimationEnd={i === index ? next : undefined}
            />
          </span>
        ))}
      </div>

      <header className={styles.top}>
        <span className={styles.brand}>MKT · WRAPPED {wrappedYear}</span>
        <button type="button" className={styles.close} onClick={close} aria-label="Đóng">✕</button>
      </header>

      <section className={styles.stage} key={slide.id} aria-live="polite" aria-label={`Trang ${index + 1} trên ${count}`}>
        {slide.id === "summary" ? <SummaryCard s={stats} onShare={onShare} status={shareStatus} /> : slide.render()}
      </section>

      <nav className={styles.navBtns}>
        <button type="button" onClick={prev} disabled={index === 0} aria-label="Trang trước">‹</button>
        <button type="button" onClick={next} disabled={last} aria-label="Trang sau">›</button>
      </nav>
    </div>
  );
}
