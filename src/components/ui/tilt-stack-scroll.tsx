"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight } from "lucide-react";
import { BlurRevealText, ScrollReveal } from "@/components/ui/blur-reveal-text";
import { cn } from "@/lib/utils";

export type TiltStackCard = {
  id?: string;
  title: string;
  /** Label kecil di kanan atas kartu, misal "Tahun 1963" atau "1963 · Jakarta". */
  kicker?: string;
  description: string;
  image: string;
  alt?: string;
  /** Chip singkat di bawah deskripsi. */
  tags?: string[];
  /** Angka/sorotan besar di kanan bawah, misal "1963". */
  price?: string;
  /** Keterangan singkat di bawah sorotan kanan bawah. */
  priceNote?: string;
  /** Label tombol aksi opsional (hanya dirender jika diisi). */
  cta?: string;
  href?: string;
  /** Warna aksen untuk titik chip dan tombol. */
  accent?: string;
};

export type TiltStackScrollProps = {
  cards: TiltStackCard[];
  eyebrow?: string;
  heading?: string;
  /** Tinggi stage sticky; section akan menggulir satu stage per kartu. */
  height?: string;
  /** Snap ke kartu terdekat saat scroll berhenti (default false agar mulus dengan Lenis). */
  snap?: boolean;
  className?: string;
};

// #region pose
export const clamp = (v: number, a: number, b: number) =>
  v < a ? a : v > b ? b : v;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export type Pose = {
  y: number;
  scale: number;
  rx: number;
  rz: number;
  shade: number;
  opacity: number;
};

/**
 * Menghitung posisi 3D kartu ke-i saat progres scroll berada di p (0 = kartu pertama, n-1 = terakhir).
 * Kartu naik dengan sedikit miring & rotasi, mendarat rata, lalu mundur & mengecil saat kartu baru menumpuk.
 */
export function pose(p: number, i: number, reduced: boolean): Pose {
  const enter = i === 0 ? 1 : clamp(p - (i - 1), 0, 1);
  const depth = clamp(p - i, 0, 3);
  if (reduced) {
    return {
      y: 0,
      scale: 1,
      rx: 0,
      rz: 0,
      shade: Math.min(depth, 1) * 0.5,
      opacity: enter >= 1 ? 1 : enter,
    };
  }
  const e = easeOut(enter);
  return {
    y: (1 - e) * 130 - depth * 3.2,
    scale: (1 - depth * 0.07) * (0.9 + 0.1 * e),
    rx: (1 - e) * 22 - depth * 9,
    rz: (1 - e) * (i % 2 ? 5 : -5),
    shade: Math.min(depth, 2) * 0.34,
    opacity: depth > 2.6 ? clamp((3 - depth) / 0.4, 0, 1) : 1,
  };
}

export const toTransform = (q: Pose) =>
  `translate3d(0,${q.y.toFixed(3)}%,0) perspective(1400px) rotateX(${q.rx.toFixed(3)}deg) rotateZ(${q.rz.toFixed(3)}deg) scale(${q.scale.toFixed(4)})`;

export const pad2 = (n: number) => (n < 10 ? "0" : "") + n;
// #endregion

const CSS = `
.tss-track {
  position: relative;
  width: 100%;
}
.tss-stage {
  position: sticky;
  top: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--background);
  color: var(--foreground);
  box-sizing: border-box;
}
.tss-rail {
  width: 96px;
  height: 2px;
  border-radius: 999px;
  background: var(--border);
  overflow: hidden;
}
.tss-rail > i {
  display: block;
  height: 100%;
  width: 100%;
  background: var(--primary);
  transform-origin: 0 50%;
  transform: scaleX(0);
}
.tss-deck {
  position: relative;
  flex: 1;
  width: 100%;
  min-height: 0;
}
.tss-card {
  position: absolute;
  inset: 0;
  border-radius: 28px;
  overflow: hidden;
  transform-origin: 50% 0;
  will-change: transform;
  backface-visibility: hidden;
  background: #0c0c0e;
  color: #ffffff;
  box-shadow:
    0 1px 0 rgba(255, 255, 255, 0.14) inset,
    0 0 0 1px rgba(255, 255, 255, 0.06),
    0 32px 64px -32px rgba(8, 10, 20, 0.48),
    0 12px 28px -16px rgba(8, 10, 20, 0.36);
}
.tss-card-img {
  object-fit: cover;
  transform: scale(1.04);
}
.tss-card::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background:
    linear-gradient(90deg, rgba(6, 7, 12, 0.86) 0%, rgba(6, 7, 12, 0.58) 44%, rgba(6, 7, 12, 0.12) 78%),
    linear-gradient(0deg, rgba(6, 7, 12, 0.72) 0%, rgba(6, 7, 12, 0) 48%);
}
.tss-shade {
  position: absolute;
  inset: 0;
  z-index: 4;
  background: #05060a;
  opacity: 0;
  pointer-events: none;
}
.tss-body {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: clamp(22px, 3.2vw, 44px);
}
.tss-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
}
.tss-num {
  font-family: var(--font-sans), ui-sans-serif, system-ui, sans-serif;
  font-size: clamp(48px, 7.5vw, 96px);
  font-weight: 700;
  line-height: 0.86;
  letter-spacing: -0.05em;
  color: rgba(255, 255, 255, 0.9);
  font-variant-numeric: tabular-nums;
}
.tss-kick {
  font-family: var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  padding: 9px 13px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.18);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: rgba(255, 255, 255, 0.94);
  white-space: nowrap;
}
.tss-bottom {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 28px;
}
.tss-copy {
  max-width: 540px;
}
.tss-title {
  font-family: var(--font-sans), ui-sans-serif, system-ui, sans-serif;
  font-size: clamp(26px, 3.6vw, 48px);
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -0.03em;
  margin: 0 0 12px;
  color: #ffffff;
}
.tss-desc {
  font-family: var(--font-sans), ui-sans-serif, system-ui, sans-serif;
  font-size: clamp(14px, 1.25vw, 16px);
  font-weight: 400;
  line-height: 1.62;
  color: rgba(255, 255, 255, 0.8);
  margin: 0;
}
.tss-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
}
.tss-tags li {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-family: var(--font-sans), ui-sans-serif, system-ui, sans-serif;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.34);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: rgba(255, 255, 255, 0.92);
}
.tss-tags li::before {
  content: "";
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--tss-accent);
}
.tss-meta {
  flex: none;
  text-align: right;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}
.tss-figure {
  font-family: var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: clamp(32px, 4.2vw, 56px);
  font-weight: 700;
  line-height: 0.95;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
  color: #ffffff;
}
.tss-note {
  display: block;
  font-family: var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.62);
  margin-top: 8px;
}
.tss-cta {
  margin-top: 16px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-sans), ui-sans-serif, system-ui, sans-serif;
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1;
  color: #0b0b0d;
  background: var(--tss-accent);
  padding: 12px 18px;
  border-radius: 999px;
  text-decoration: none;
  border: 0;
  cursor: pointer;
  box-shadow:
    0 1px 0 rgba(255, 255, 255, 0.5) inset,
    0 10px 24px -10px var(--tss-accent);
  transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s;
}
.tss-cta:hover {
  transform: translateY(-2px) scale(1.02);
}
.tss-cta:active {
  transform: scale(0.98);
}
.tss-cta:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 3px;
}
.tss-cta svg {
  transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.tss-cta:hover svg {
  transform: translateX(3px);
}
@media (max-width: 640px) {
  .tss-card {
    border-radius: 22px;
  }
  .tss-card::before {
    background: linear-gradient(
      0deg,
      rgba(6, 7, 12, 0.92) 0%,
      rgba(6, 7, 12, 0.62) 55%,
      rgba(6, 7, 12, 0.14) 100%
    );
  }
  .tss-bottom {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }
  .tss-meta {
    text-align: left;
    align-items: flex-start;
    flex-direction: row;
    width: 100%;
    justify-content: space-between;
    align-items: flex-end;
  }
  .tss-desc {
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
}
@media (prefers-reduced-motion: reduce) {
  .tss-cta,
  .tss-cta svg {
    transition: none;
  }
}
`;

export default function TiltStackScroll({
  cards,
  eyebrow = "Perjalanan Organisasi",
  heading = "Sejarah PIKI",
  height = "100svh",
  snap = false,
  className = "",
}: TiltStackScrollProps) {
  const track = useRef<HTMLDivElement | null>(null);
  const els = useRef<(HTMLElement | null)[]>([]);
  const shades = useRef<(HTMLDivElement | null)[]>([]);
  const count = useRef<HTMLElement | null>(null);
  const rail = useRef<HTMLElement | null>(null);
  const n = cards.length;

  useEffect(() => {
    if (n === 0 || !track.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = mq.matches;
    let last = -1;
    let p = 0;

    const paint = () => {
      for (let i = 0; i < n; i++) {
        const el = els.current[i];
        if (!el) continue;
        const q = pose(p, i, reduced);
        el.style.transform = toTransform(q);
        el.style.opacity = String(q.opacity);
        const sh = shades.current[i];
        if (sh) sh.style.opacity = String(q.shade);
      }
      const idx = Math.min(n - 1, Math.max(0, Math.round(p)));
      if (idx !== last && count.current) {
        last = idx;
        count.current.textContent = pad2(idx + 1);
      }
      if (rail.current) {
        const ratio = n > 1 ? p / (n - 1) : 1;
        rail.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
    };

    const trigger = ScrollTrigger.create({
      trigger: track.current,
      start: "top top",
      end: "bottom bottom",
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        p = self.progress * Math.max(n - 1, 0);
        paint();
      },
      snap:
        snap && !reduced && n > 1
          ? {
              snapTo: 1 / (n - 1),
              duration: { min: 0.25, max: 0.65 },
              delay: 0.12,
              ease: "power2.inOut",
            }
          : undefined,
    });

    paint();
    ScrollTrigger.refresh();

    const onMotionChange = () => {
      reduced = mq.matches;
      paint();
    };
    mq.addEventListener("change", onMotionChange);

    return () => {
      mq.removeEventListener("change", onMotionChange);
      trigger.kill();
    };
  }, [n, snap]);

  if (n === 0) return null;

  return (
    <div
      ref={track}
      className={cn("tss-track", className)}
      style={{ height: `calc(${height} * ${Math.max(n, 1)})` }}
    >
      <style>{CSS}</style>
      <section
        className="tss-stage"
        style={{ height }}
        aria-roledescription="carousel"
        aria-label={heading}
      >
        <div className="mx-auto flex h-full w-full max-w-7xl flex-col px-4 pb-8 pt-20 sm:px-6 md:pb-10 md:pt-24 lg:px-12">
          <header className="relative z-10 mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end md:mb-8">
            <div>
              {eyebrow && (
                <ScrollReveal y={12}>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary md:text-sm">
                    {eyebrow}
                  </p>
                </ScrollReveal>
              )}
              <BlurRevealText
                as="h2"
                text={heading}
                className="text-3xl font-bold tracking-tight text-foreground md:text-5xl lg:text-6xl"
              />
            </div>

            <div
              className="flex flex-none items-center gap-3 font-mono text-xs tracking-wider text-muted-foreground tabular-nums"
              aria-hidden="true"
            >
              <span className="inline-flex items-baseline gap-1.5">
                <b
                  ref={count}
                  className="text-xl font-semibold tracking-tight text-foreground md:text-2xl"
                >
                  01
                </b>
                <span>/ {pad2(n)}</span>
              </span>
              <span className="tss-rail">
                <i ref={rail} />
              </span>
            </div>
          </header>

          <ScrollReveal
            y={24}
            delay={0.08}
            className="tss-deck"
          >
            {cards.map((c, i) => {
              const isExternal = c.image.startsWith("http");
              const isInternalHref = Boolean(c.href && c.href.startsWith("/"));
              const cardStyle = {
                zIndex: i + 1,
                "--tss-accent": c.accent ?? "#60a5fa",
              } as CSSProperties;

              return (
                <article
                  key={c.id ?? `${c.title}-${i}`}
                  className="tss-card"
                  ref={(el) => {
                    els.current[i] = el;
                  }}
                  style={cardStyle}
                  aria-roledescription="slide"
                  aria-label={`${pad2(i + 1)} dari ${pad2(n)}: ${c.title}`}
                >
                  <Image
                    src={c.image}
                    alt={c.alt ?? c.title}
                    fill
                    unoptimized={isExternal}
                    priority={i === 0}
                    sizes="(max-width: 768px) 95vw, 1280px"
                    draggable={false}
                    className="tss-card-img"
                  />

                  <div className="tss-body">
                    <div className="tss-top">
                      <span className="tss-num">{pad2(i + 1)}</span>
                      {c.kicker && <span className="tss-kick">{c.kicker}</span>}
                    </div>

                    <div className="tss-bottom">
                      <div className="tss-copy">
                        <h3 className="tss-title">{c.title}</h3>
                        <p className="tss-desc">{c.description}</p>
                        {c.tags && c.tags.length > 0 && (
                          <ul className="tss-tags">
                            {c.tags.map((t) => (
                              <li key={t}>{t}</li>
                            ))}
                          </ul>
                        )}
                      </div>

                      {(c.price || c.cta) && (
                        <div className="tss-meta">
                          {c.price && (
                            <div>
                              <div className="tss-figure">{c.price}</div>
                              {c.priceNote && (
                                <span className="tss-note">{c.priceNote}</span>
                              )}
                            </div>
                          )}
                          {c.cta &&
                            (isInternalHref && c.href ? (
                              <Link href={c.href} className="tss-cta">
                                {c.cta}
                                <ArrowRight className="size-4" aria-hidden="true" />
                              </Link>
                            ) : (
                              <a
                                className="tss-cta"
                                href={c.href ?? "#"}
                                onClick={
                                  c.href ? undefined : (e) => e.preventDefault()
                                }
                              >
                                {c.cta}
                                <ArrowRight className="size-4" aria-hidden="true" />
                              </a>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div
                    className="tss-shade"
                    ref={(el) => {
                      shades.current[i] = el;
                    }}
                  />
                </article>
              );
            })}
          </ScrollReveal>
        </div>
      </section>
    </div>
  );
}
