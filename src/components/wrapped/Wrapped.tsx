"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode, type PointerEvent as ReactPointerEvent } from "react";
import { startOfDay } from "@/lib/countdown";
import { sitePath } from "@/lib/site-path";
import { computeStats, duel, highlightMonths, highlightsUrl, wrappedData, wrappedNames, wrappedPortraits, wrappedYear, type Highlight, type WrappedStats } from "@/lib/wrapped";
import { shareSummary } from "./shareCard";
import styles from "./Wrapped.module.css";

const SLIDE_MS = 7000;
const { him, her } = wrappedNames;
const fmt = (n: number) => n.toLocaleString("vi-VN");
const st = (i: number) => ({ "--i": i }) as CSSProperties;
// Shrink the big number when it has many digits so it always fits the frame.
const gsize = (n: number) => ({ fontSize: `${Math.min(31, 82 / (fmt(n).length * 0.62))}cqw` }) as CSSProperties;
const nameOf = (side: "him" | "her") => wrappedNames[side];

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
  return <>{fmt(useCountUp(value))}</>;
}

const Demo = () => (wrappedData.placeholder ? <span className={styles.demo}>SỐ LIỆU MẪU</span> : null);

// A full-bleed photo with a slow Ken Burns drift and the site's dark-pink wash on top.
function PhotoBg({ src, tint = "dark", pos = "center" }: { src: string; tint?: "dark" | "soft"; pos?: string }) {
  return (
    <div className={`${styles.photoBg} ${tint === "soft" ? styles.soft : ""}`} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={sitePath(src)} alt="" style={{ objectPosition: pos }} />
      <i />
    </div>
  );
}

function Avatar({ side }: { side: "him" | "her" }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={styles.avatar} src={sitePath(wrappedPortraits[side])} alt={nameOf(side)} />
  );
}

// Head-to-head between the two of them: who sent / said / called more.
function Duel({ eyebrow, big, unit, pair, verb, bg }: { eyebrow: string; big: number; unit: string; pair: { him: number; her: number }; verb: string; bg: string }) {
  const d = duel(pair);
  const max = Math.max(pair.him, pair.her, 1);
  return (
    <>
      <PhotoBg src={bg} />
      <div className={styles.copy}>
        <p className={`${styles.eyebrow} ${styles.rise}`}>{eyebrow} <Demo /></p>
        <div className={`${styles.giant} ${styles.rise}`} style={{ ...st(1), ...gsize(big) }}><Num value={big} /></div>
        <h2 className={`${styles.title} ${styles.rise}`} style={st(2)}>{unit}</h2>
        <div className={styles.duel}>
          {(["him", "her"] as const).map((side, i) => (
            <div key={side} className={`${styles.row} ${d.winner === side ? styles.win : ""}`} style={st(i + 3)}>
              <Avatar side={side} />
              <div className={styles.rowBody}>
                <div className={styles.rowTop}><b>{nameOf(side)}</b><span><Num value={pair[side]} />{d.winner === side && <em>♛</em>}</span></div>
                <div className={styles.meter}><i style={{ "--w": `${(pair[side] / max) * 100}%`, "--d": `${600 + i * 150}ms` } as CSSProperties} /></div>
              </div>
            </div>
          ))}
        </div>
        <p className={`${styles.small} ${styles.rise}`} style={st(6)}>
          {d.winner ? <><b>{nameOf(d.winner)}</b> {verb} nhiều hơn <b>{fmt(d.gap)}</b> lần. Anh/em đều đáng yêu như nhau thôi ♥</> : <>Hai đứa bằng nhau luôn, đúng là một đôi ♥</>}
        </p>
      </div>
    </>
  );
}

type Slide = { id: string; tone: string; ms?: number; render: () => ReactNode };

function buildSlides(s: WrappedStats, highlights: Highlight[]): Slide[] {
  const p = s.photos;
  const pick = (i: number) => p.all[i % p.all.length];
  const d = wrappedData;
  const callHours = Math.round((d.calls.totalMinutes / 60) * 10) / 10;
  const callDuel = duel(d.calls);
  const msgWinner = duel(d.messages).winner;
  const nhoWinner = duel(d.nho).winner;
  const yeuWinner = duel(d.yeu).winner;
  const nightWinner = duel(d.nightOwl).winner;
  const startWinner = duel(d.conversationStarters).winner;
  const voiceWinner = duel(d.voiceSent).winner;
  const peakCount = Math.max(...d.perHour, 1);
  const peakHour = d.perHour.indexOf(peakCount);
  const fasterReply = d.replyMinutes.him <= d.replyMinutes.her ? "him" : "her";
  const fmtMin = (m: number) => (m < 1 ? "dưới 1 phút" : m < 60 ? `${fmt(Math.round(m * 10) / 10)} phút` : `${fmt(Math.round(m / 6) / 10)} giờ`);
  const busiestLabel = d.busiestDay.date ? `${d.busiestDay.date.slice(8, 10)}.${d.busiestDay.date.slice(5, 7)}` : "";

  return [
    {
      id: "intro",
      tone: "night",
      render: () => (
        <>
          <PhotoBg src={pick(0)} tint="soft" />
          <div className={`${styles.copy} ${styles.center}`}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>{him} &amp; {her}</p>
            <h1 className={`${styles.mega} ${styles.rise}`} style={st(1)}>Wrapped<br />{wrappedYear}</h1>
            <p className={`${styles.small} ${styles.rise}`} style={st(3)}>Một năm của hai đứa mình, kể bằng ảnh và những con số thật. Chạm để bắt đầu ♥</p>
          </div>
        </>
      ),
    },
    {
      id: "days",
      tone: "plum",
      render: () => (
        <>
          <PhotoBg src={pick(3)} />
          <div className={styles.copy}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>Năm nay mình đã yêu nhau</p>
            <div className={`${styles.giant} ${styles.rise}`} style={{ ...st(1), ...gsize(s.daysTogether) }}><Num value={s.daysTogether} /></div>
            <h2 className={`${styles.title} ${styles.rise}`} style={st(2)}>ngày</h2>
            <p className={`${styles.small} ${styles.rise}`} style={st(4)}>Từ 11.07.{wrappedYear}, tức là khoảng <b>{fmt(s.daysTogether * 24)}</b> giờ có nhau trong đời.</p>
          </div>
        </>
      ),
    },
    {
      id: "pair",
      tone: "night",
      render: () => (
        <>
          <div className={styles.split} aria-hidden>
            {(["him", "her"] as const).map((side, i) => (
              <div key={side} className={styles.half} style={st(i)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={sitePath(wrappedPortraits[side])} alt="" />
                <i />
                <b>{nameOf(side)}</b>
              </div>
            ))}
            <span className={styles.heartBadge}>♥</span>
          </div>
          <div className={`${styles.copy} ${styles.bottomOnly}`}>
            <p className={`${styles.eyebrow} ${styles.rise}`} style={st(2)}>Hai người, một năm</p>
            <p className={`${styles.small} ${styles.rise}`} style={st(3)}>{him} gửi {fmt(d.photosSent.him)} ảnh, {her} gửi {fmt(d.photosSent.her)} ảnh <Demo /></p>
          </div>
        </>
      ),
    },
    {
      id: "photos",
      tone: "plum",
      render: () => (
        <>
          <PhotoBg src={p.busiest?.cover ?? pick(5)} />
          <div className={styles.copy}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>Ký ức của mình có</p>
            <div className={`${styles.giant} ${styles.rise}`} style={{ ...st(1), ...gsize(p.count) }}><Num value={p.count} /></div>
            <h2 className={`${styles.title} ${styles.rise}`} style={st(2)}>tấm ảnh &amp; {p.videos} video</h2>
            {p.busiest && <p className={`${styles.small} ${styles.rise}`} style={st(4)}>Nhiều nhất vào <b>{p.busiest.label}</b>, với {p.busiest.count} khoảnh khắc.</p>}
          </div>
        </>
      ),
    },
    {
      id: "months",
      tone: "night",
      render: () => (
        <div className={styles.copy}>
          <p className={`${styles.eyebrow} ${styles.rise}`}>Những ngày đáng nhớ nhất</p>
          <div className={styles.months}>
            {p.days.map((m, i) => (
              <figure key={m.label} style={{ ...st(i + 1), "--r": `${((i * 5) % 7) - 3}deg` } as CSSProperties}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={sitePath(m.cover)} alt="" />
                <figcaption><b>{m.label}</b><span>{m.count} khoảnh khắc</span></figcaption>
              </figure>
            ))}
          </div>
        </div>
      ),
    },
    ...highlightMonths(highlights).map((hm): Slide => ({
      id: `month-${hm.month}`,
      tone: hm.month % 2 ? "plum" : "night",
      ms: 5500,
      render: () => (
        <>
          <PhotoBg src={hm.hero.file} pos={hm.hero.pos} tint="soft" />
          <div className={styles.copy}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>{hm.hero.who === "both" ? "Hai đứa bên nhau" : `Khoảnh khắc của ${nameOf(hm.hero.who)}`}</p>
            <h2 className={`${styles.title} ${styles.rise}`} style={st(1)}>{hm.label}</h2>
            <p className={`${styles.small} ${styles.rise}`} style={st(2)}><b>{fmt(d.perMonth[hm.month - 1] ?? 0)}</b> tin nhắn trong tháng này</p>
            <div className={styles.strip}>
              {hm.rest.map((h, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={h.file} src={sitePath(h.file)} alt="" loading="lazy" style={{ ...st(i + 3), "--r": `${[-3, 2, -2][i % 3]}deg`, objectPosition: h.pos } as CSSProperties} />
              ))}
            </div>
          </div>
        </>
      ),
    })),
    {
      id: "messages",
      tone: "plum",
      render: () => <Duel eyebrow="Mình đã nhắn cho nhau" big={d.messages.him + d.messages.her} unit="tin nhắn" pair={d.messages} verb="nhắn" bg={msgWinner ? p[msgWinner][0] : pick(7)} />,
    },
    {
      id: "nho",
      tone: "night",
      render: () => <Duel eyebrow="Những lần nói nhớ" big={d.nho.him + d.nho.her} unit="lần “nhớ” nhau" pair={d.nho} verb="nói nhớ" bg={nhoWinner ? p[nhoWinner][0] : pick(9)} />,
    },
    {
      id: "yeu",
      tone: "plum",
      render: () => <Duel eyebrow="Những lần nói yêu" big={d.yeu.him + d.yeu.her} unit="lần “yêu” nhau" pair={d.yeu} verb="nói yêu" bg={yeuWinner ? p[yeuWinner][0] : pick(11)} />,
    },
    {
      id: "streak",
      tone: "plum",
      render: () => (
        <>
          <PhotoBg src={pick(4)} />
          <div className={styles.copy}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>Chuỗi nhắn tin dài nhất</p>
            <div className={`${styles.giant} ${styles.rise}`} style={{ ...st(1), ...gsize(d.longestStreak) }}><Num value={d.longestStreak} /></div>
            <h2 className={`${styles.title} ${styles.rise}`} style={st(2)}>ngày liên tiếp</h2>
            <p className={`${styles.small} ${styles.rise}`} style={st(4)}>Mình nhắn nhau <b>{fmt(d.activeDays)}</b> trên <b>{fmt(d.spanDays)}</b> ngày, gần như chưa ngày nào bỏ lỡ nhau. Ngày sôi nổi nhất là <b>{busiestLabel}</b> với <b>{fmt(d.busiestDay.count)}</b> tin nhắn.</p>
          </div>
        </>
      ),
    },
    {
      id: "rhythm",
      tone: "night",
      render: () => (
        <>
          <PhotoBg src={pick(6)} tint="soft" />
          <div className={styles.copy}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>Giờ vàng của hai đứa</p>
            <h2 className={`${styles.title} ${styles.rise}`} style={st(1)}>Hay nhắn nhất lúc <span className={styles.hl}>{peakHour}h</span></h2>
            <div className={styles.hours} aria-hidden>
              {d.perHour.map((n, h) => <i key={h} className={h === peakHour ? styles.peak : ""} style={{ "--h": (n / peakCount) * 100, "--i": h } as CSSProperties} />)}
            </div>
            <div className={styles.hoursAxis} aria-hidden><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>23h</span></div>
            <p className={`${styles.small} ${styles.rise}`} style={st(5)}>Có tới <b>{fmt(d.nightOwl.him + d.nightOwl.her)}</b> tin nhắn gửi sau nửa đêm (0h–5h). <b>{nameOf(nightWinner ?? "him")}</b> thức khuya hơn một chút ♥</p>
          </div>
        </>
      ),
    },
    {
      id: "starters",
      tone: "plum",
      render: () => <Duel eyebrow="Ai nhắn trước" big={d.conversationStarters.him + d.conversationStarters.her} unit="lần mở lời sau khi im lặng" pair={d.conversationStarters} verb="nhắn trước" bg={startWinner ? p[startWinner][0] : pick(8)} />,
    },
    {
      id: "reply",
      tone: "night",
      render: () => (
        <>
          <PhotoBg src={pick(10)} />
          <div className={styles.copy}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>Tốc độ trả lời</p>
            <h2 className={`${styles.title} ${styles.rise}`} style={st(1)}><span className={styles.hl}>{nameOf(fasterReply)}</span> rep nhanh hơn, trung bình chỉ {fmtMin(d.replyMinutes[fasterReply])}</h2>
            <div className={`${styles.trio} ${styles.rise}`} style={st(3)}>
              <div><b>{fmtMin(d.replyMinutes.him)}</b><span>{him} trả lời</span></div>
              <div><b>{fmtMin(d.replyMinutes.her)}</b><span>{her} trả lời</span></div>
              <div><b>{d.avgWords.him}/{d.avgWords.her}</b><span>chữ mỗi tin ({him}/{her})</span></div>
            </div>
            <p className={`${styles.small} ${styles.rise}`} style={st(5)}>Im lặng lâu nhất cũng chỉ <b>{d.longestSilenceHours} giờ</b>. Tin nhắn dài nhất có <b>{d.longestMessageWords}</b> chữ.</p>
          </div>
        </>
      ),
    },
    {
      id: "voice",
      tone: "plum",
      render: () => <Duel eyebrow="Những tin nhắn thoại" big={d.voiceSent.him + d.voiceSent.her} unit="lần nghe giọng nhau" pair={d.voiceSent} verb="gửi thoại" bg={voiceWinner ? p[voiceWinner][0] : pick(12)} />,
    },
    {
      id: "little",
      tone: "night",
      render: () => (
        <>
          <PhotoBg src={pick(14)} />
          <div className={styles.copy}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>Những điều nhỏ bé</p>
            <div className={`${styles.trio} ${styles.rise}`} style={st(1)}>
              <div><b>{fmt(d.goodnight.him + d.goodnight.her)}</b><span>lời chúc ngủ ngon</span></div>
              <div><b>{fmt(d.reactions.him + d.reactions.her)}</b><span>lần thả cảm xúc</span></div>
              <div><b>{fmt(d.sorry.him + d.sorry.her)}</b><span>lần xin lỗi</span></div>
            </div>
            <div className={styles.chips}>
              {d.topEmojis.map((e, i) => <span key={e.emoji} style={st(i + 3)}>{e.emoji} {fmt(e.count)}</span>)}
              <span style={st(9)}>🎬 {fmt(d.videosSent.him + d.videosSent.her)} video</span>
              <span style={st(10)}>🔗 {fmt(d.shares.him + d.shares.her)} reel &amp; link</span>
            </div>
            <p className={`${styles.small} ${styles.rise}`} style={st(11)}>Emoji hay dùng nhất của hai đứa: {d.topEmojis[0]?.emoji}</p>
          </div>
        </>
      ),
    },
    {
      id: "calls",
      tone: "night",
      render: () => (
        <>
          <PhotoBg src={pick(13)} />
          <div className={styles.copy}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>Những cuộc gọi xuyên múi giờ <Demo /></p>
            <div className={`${styles.giant} ${styles.rise}`} style={{ ...st(1), ...gsize(d.calls.him + d.calls.her) }}><Num value={d.calls.him + d.calls.her} /></div>
            <h2 className={`${styles.title} ${styles.rise}`} style={st(2)}>cuộc gọi</h2>
            <div className={`${styles.trio} ${styles.rise}`} style={st(3)}>
              <div><b>{fmt(callHours)}</b><span>giờ bên nhau</span></div>
              <div><b>{fmt(d.calls.longestMinutes)}</b><span>phút cuộc dài nhất</span></div>
              <div><b>{callDuel.winner ? nameOf(callDuel.winner) : "Hai đứa"}</b><span>gọi trước nhiều hơn</span></div>
            </div>
          </div>
        </>
      ),
    },
    {
      id: "milestones",
      tone: "plum",
      render: () => (
        <>
          <PhotoBg src={pick(15)} />
          <div className={styles.copy}>
            <p className={`${styles.eyebrow} ${styles.rise}`}>Cột mốc &amp; cây tình yêu</p>
            <h2 className={`${styles.title} ${styles.rise}`} style={st(1)}>Mình đã đi qua <span className={styles.hl}>{s.milestonesHit.length}</span> mốc, cây đang ở giai đoạn “{s.tree.stage}”</h2>
            <div className={styles.chips}>
              {s.milestonesHit.map((m, i) => <span key={m} style={st(i + 2)}>♥ {m} ngày</span>)}
              <span style={st(8)}>🌸 {s.tree.flowers}/16 hoa</span>
            </div>
            {s.nextMilestone && <p className={`${styles.small} ${styles.rise}`} style={st(9)}>Mốc tiếp theo: <b>{s.nextMilestone.days} ngày</b>, còn {s.nextMilestone.left} ngày nữa. Rồi gặp nhau sau {s.waitTotal - s.waitDays} ngày.</p>}
          </div>
        </>
      ),
    },
    {
      id: "mosaic",
      tone: "night",
      render: () => (
        <div className={styles.copy}>
          <p className={`${styles.eyebrow} ${styles.rise}`}>Những khoảnh khắc của {him} &amp; {her}</p>
          <div className={styles.mosaic}>
            {Array.from({ length: 20 }, (_, i) => pick(i)).map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={`${src}-${i}`} src={sitePath(src)} alt="" loading="lazy" style={{ "--r": `${((i * 5) % 7) - 3}deg`, "--i": i } as CSSProperties} />
            ))}
          </div>
        </div>
      ),
    },
    { id: "summary", tone: "plum", render: () => null },
  ];
}

function SummaryCard({ s, onShare, status }: { s: WrappedStats; onShare: () => void; status: string }) {
  const d = wrappedData;
  const wins = [
    ["Nhắn nhiều nhất", duel(d.messages).winner],
    ["Nhớ nhiều nhất", duel(d.nho).winner],
    ["Yêu nhiều nhất", duel(d.yeu).winner],
    ["Gọi nhiều nhất", duel(d.calls).winner],
  ] as const;
  return (
    <>
      <PhotoBg src={s.photos.all[1]} />
      <div className={`${styles.copy} ${styles.center}`}>
        <div className={`${styles.card} ${styles.pop}`}>
          <p className={styles.cardTop}>{him} &amp; {her}<span>WRAPPED {wrappedYear}</span></p>
          <div className={styles.cardPhotos}>
            {[2, 5, 8].map((n) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={n} src={sitePath(s.photos.all[n % s.photos.all.length])} alt="" />
            ))}
          </div>
          <div className={styles.cardBig}>{fmt(s.daysTogether)}<small>ngày yêu</small></div>
          <div className={styles.cardWins}>
            {wins.map(([label, w]) => <div key={label}><small>{label}</small><b>{w ? nameOf(w) : "Hòa"}</b></div>)}
          </div>
          <div className={styles.cardStats}>
            <div><b>{fmt(d.messages.him + d.messages.her)}</b><small>tin nhắn</small></div>
            <div><b>{d.calls.him + d.calls.her}</b><small>cuộc gọi</small></div>
            <div><b>{s.photos.count}</b><small>tấm ảnh</small></div>
          </div>
          <p className={styles.cardFoot}>Hẹn gặp nhau 01.01.2027 ♥ {wrappedData.placeholder && "· số liệu mẫu"}</p>
        </div>
        <button type="button" className={styles.shareBtn} onClick={onShare}>{status || "Chia sẻ thẻ tổng kết"}</button>
      </div>
    </>
  );
}

const subscribeNone = () => () => {};

export function Wrapped() {
  const router = useRouter();
  // Today's date as a number: null on the server (and first client render) so the static page never mismatches.
  const todayKey = useSyncExternalStore(subscribeNone, () => startOfDay(new Date()), () => null);
  // Private photos exist only on the local machine (gitignored); on the deployed site this 404s and is ignored.
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  useEffect(() => {
    let alive = true;
    fetch(sitePath(highlightsUrl))
      .then((r) => (r.ok && (r.headers.get("content-type") ?? "").includes("json") ? r.json() : []))
      .then((list) => { if (alive && Array.isArray(list)) setHighlights(list as Highlight[]); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  const stats = useMemo(() => (todayKey === null ? null : computeStats(todayKey, highlights)), [todayKey, highlights]);
  const slides = useMemo(() => (stats ? buildSlides(stats, highlights) : []), [stats, highlights]);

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

  if (!stats || count === 0) return <div className={styles.root} />;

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
    const pr = press.current;
    press.current = null;
    if (holdTimer.current) clearTimeout(holdTimer.current);
    setPaused(false);
    if (!pr) return;
    const dx = e.clientX - pr.x;
    const dy = e.clientY - pr.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) next();
      else prev();
    } else if (!pr.held) {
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
    <div className={styles.root} onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={onCancel} onPointerLeave={onCancel}>
      <div className={`${styles.frame} ${styles[slide.tone]}`} data-frame>
        <div className={styles.aurora} aria-hidden><i /><i /></div>
        <div className={styles.progress} aria-hidden>
          {slides.map((sl, i) => (
            <span key={sl.id} className={styles.seg}>
              <i
                className={`${i < index || (i === index && last) ? styles.full : ""} ${i === index && !last ? styles.run : ""}`}
                style={{ animationDuration: `${sl.ms ?? SLIDE_MS}ms`, animationPlayState: paused ? "paused" : "running" }}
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
      </div>

      <nav className={styles.navBtns}>
        <button type="button" onClick={prev} disabled={index === 0} aria-label="Trang trước">‹</button>
        <button type="button" onClick={next} disabled={last} aria-label="Trang sau">›</button>
      </nav>
    </div>
  );
}
