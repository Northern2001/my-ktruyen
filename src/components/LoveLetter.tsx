"use client";

import { Dancing_Script, Lora } from "next/font/google";
import { useEffect, useMemo, useRef, useState } from "react";
import { letterFrom, letterParagraphs, letterSign, letterTitle } from "../lib/love-letter";
import styles from "./LoveLetter.module.css";

const script = Dancing_Script({ subsets: ["latin", "vietnamese"], weight: ["600"], display: "swap", variable: "--font-letter-script" });
const serif = Lora({ subsets: ["latin", "vietnamese"], style: ["italic"], display: "swap", variable: "--font-letter-serif" });

type Stage = "envelope" | "opening" | "writing" | "done";

const charDelayMs = 38;
const pauseAfterParagraphMs = 520;

const petals = Array.from({ length: 22 }, (_, index) => ({
  left: (index * 4.7 + 3) % 100,
  delay: (index * 0.83) % 9,
  duration: 9 + ((index * 1.7) % 7),
  size: 10 + ((index * 5) % 14),
  drift: ((index * 37) % 120) - 60,
}));

const sparkles = Array.from({ length: 16 }, (_, index) => ({
  left: (index * 13.1 + 6) % 96,
  top: (index * 29.3 + 8) % 92,
  delay: (index * 0.61) % 5,
  size: 3 + (index % 4) * 2,
}));

function Heart({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 20.5S3.5 15 3.5 9.2A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.5 2.8c0 5.8-8.5 11.3-8.5 11.3Z" />
    </svg>
  );
}

export function LoveLetter({ onClose }: { onClose: () => void }) {
  const [stage, setStage] = useState<Stage>("envelope");
  // Characters revealed so far across the whole letter.
  const [typed, setTyped] = useState(0);
  const paperRef = useRef<HTMLDivElement>(null);

  const total = useMemo(
    () => letterParagraphs.reduce((sum, paragraph) => sum + paragraph.length, 0),
    [],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  useEffect(() => {
    if (stage !== "opening") return;
    const timer = window.setTimeout(() => setStage("writing"), 1500);
    return () => window.clearTimeout(timer);
  }, [stage]);

  useEffect(() => {
    if (stage !== "writing") return;
    if (typed >= total) {
      const timer = window.setTimeout(() => setStage("done"), 700);
      return () => window.clearTimeout(timer);
    }

    // Pause a little at the end of each paragraph, like a pen lifting off paper.
    let boundary = 0;
    let atBreak = false;
    for (const paragraph of letterParagraphs) {
      boundary += paragraph.length;
      if (typed === boundary) atBreak = true;
    }
    const char = letterParagraphs.join("")[typed - 1] ?? "";
    const extra = atBreak ? pauseAfterParagraphMs : /[,.]/.test(char) ? 140 : 0;

    const timer = window.setTimeout(() => setTyped((value) => value + 1), charDelayMs + extra);
    return () => window.clearTimeout(timer);
  }, [stage, typed, total]);

  useEffect(() => {
    const paper = paperRef.current;
    if (paper && stage === "writing") paper.scrollTop = paper.scrollHeight;
  }, [typed, stage]);

  const skip = () => {
    setTyped(total);
    setStage("done");
  };

  const revealed = stage === "envelope" || stage === "opening" ? 0 : typed;
  const rendered = letterParagraphs.map((paragraph, index) => {
    const offset = letterParagraphs.slice(0, index).reduce((sum, item) => sum + item.length, 0);
    const shown = Math.max(0, Math.min(paragraph.length, revealed - offset));
    return { text: paragraph.slice(0, shown), started: shown > 0, full: shown === paragraph.length };
  });
  const activeIndex = rendered.findIndex((item) => !item.full);
  const showPaper = stage === "writing" || stage === "done";

  return (
    <div className={`${styles.overlay} ${script.variable} ${serif.variable}`} data-stage={stage} role="dialog" aria-modal="true" aria-label="Bức thư kỷ niệm">
      <div className={styles.glow} aria-hidden="true" />

      <div className={styles.petals} aria-hidden="true">
        {petals.map((petal, index) => (
          <span
            key={index}
            style={{
              left: `${petal.left}%`,
              width: petal.size,
              height: petal.size,
              animationDelay: `${petal.delay}s`,
              animationDuration: `${petal.duration}s`,
              ["--drift" as string]: `${petal.drift}px`,
            }}
          >
            <Heart />
          </span>
        ))}
      </div>

      <div className={styles.sparkles} aria-hidden="true">
        {sparkles.map((sparkle, index) => (
          <i
            key={index}
            style={{
              left: `${sparkle.left}%`,
              top: `${sparkle.top}%`,
              width: sparkle.size,
              height: sparkle.size,
              animationDelay: `${sparkle.delay}s`,
            }}
          />
        ))}
      </div>

      <button className={styles.close} type="button" onClick={onClose} aria-label="Đóng thư">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      </button>

      {!showPaper && (
        <button
          className={styles.envelope}
          type="button"
          onClick={() => stage === "envelope" && setStage("opening")}
          aria-label="Mở thư"
        >
          <span className={styles.envBack} />
          <span className={styles.envLetter} />
          <span className={styles.envFront} />
          <span className={styles.envFlap} />
          <span className={styles.seal}>
            <Heart />
          </span>
          <span className={styles.envHint}>Chạm để mở thư</span>
        </button>
      )}

      {showPaper && (
        <article className={styles.paper}>
          <div className={styles.paperScroll} ref={paperRef}>
            <header className={styles.paperHeader}>
              <span className={styles.date}>11 · 12</span>
              <h2>{letterTitle}</h2>
              <span className={styles.rule}>
                <Heart />
              </span>
            </header>

            <div className={styles.body}>
              {rendered.map((item, index) =>
                item.started ? (
                  <p key={index}>
                    {item.text}
                    {stage === "writing" && index === activeIndex && <span className={styles.caret} />}
                  </p>
                ) : null,
              )}
            </div>

            {stage === "done" && (
              <footer className={styles.signature}>
                <strong>{letterSign}</strong>
                <span>{letterFrom}</span>
                <Heart className={styles.bigHeart} />
              </footer>
            )}
          </div>

          {stage === "writing" && (
            <button className={styles.skip} type="button" onClick={skip}>
              Đọc nhanh
            </button>
          )}
        </article>
      )}
    </div>
  );
}
