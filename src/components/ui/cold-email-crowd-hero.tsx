"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { animate, stagger } from "motion";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

/* Open Peeps (CC0) crowd illustrations */
const ASSET = (id: string) =>
  `https://wbarljqnwyapytycfglm.supabase.co/storage/v1/object/public/canvas_assets/c5b084d7-d978-4942-8775-19c92226e9c1/${id}.svg`;

const PEEPS = [
  "381d6479-f5b5-49ca-82f3-474c87c62996",
  "9df39fca-20db-4273-bf7e-488d04a13321",
  "3c8ee64a-67b3-4a2c-84d5-c665c725e7c5",
  "3ccafa92-f479-4885-a6fb-0af92993b7f6",
  "735686b6-9bd5-4ab1-9fe6-59c50b5e2eb0",
  "3f775475-8920-4f55-b7c1-16bf192a0b1f",
  "b56ceaf5-7fb3-40a2-bb1a-d41c547c71ca",
  "4bd0452d-b321-4488-b57a-0c52dc73ceb1",
  "5d3553c5-a46f-4238-bcb5-02ff60b0f907",
  "6669baf9-e6d8-476b-abd4-e3d52517aee8",
  "2a2fffcb-9e4e-4610-a2ec-c2c334e29001",
  "742a5c0b-c77f-4ab3-96eb-dbca387f5ff8",
  "da0b3073-d6fd-46d2-a1f6-747fbfedf2b1",
  "d9738cd5-9685-47c4-9eab-e004c4d83776",
  "706557e0-8408-4b07-bcab-2968cf4c493e",
  "45a054f3-181d-4746-983d-12be5078e2f0",
  "38ab3806-883c-4868-9198-a1db96941d06",
  "6a165ed6-e6e5-4695-9aff-bd2cd51c4b1e",
  "c5d7e55b-3899-4297-8632-a5f6a186ac05",
  "25b3470e-e046-42f5-9b36-591d37e72d28",
].map(ASSET);

export type Reach = {
  tag: string;
  tc: "caution" | "route" | "plain";
  signal: string;
  lab: string;
  line: string;
  rtag: string;
  rc: "caution" | "route" | "plain";
  reply: string;
};

export const DEFAULT_PIKI_REACHES: Reach[] = [
  {
    tag: "Pendaftar",
    tc: "caution",
    signal: "Rina mendaftar anggota DPC Jakarta Selatan",
    lab: "Verifikasi DPC",
    line: "Berkas KTP sesuai, lanjut persetujuan...",
    rtag: "KTA Terbit",
    rc: "route",
    reply: "Terima kasih, KTA digital sudah masuk di portal",
  },
  {
    tag: "Agenda",
    tc: "route",
    signal: "DPD Sumatera Utara menjadwalkan diskusi publik",
    lab: "Notifikasi Cabang",
    line: "Jadwal dan tautan registrasi dikirim...",
    rtag: "Hadir",
    rc: "route",
    reply: "Siap hadir, saya sudah catat jadwalnya",
  },
  {
    tag: "Pengurus",
    tc: "plain",
    signal: "Budi memperbarui domisili cabang Surabaya",
    lab: "Satu Data",
    line: "Data wilayah dan bidang profesi tersinkron...",
    rtag: "Terverifikasi",
    rc: "route",
    reply: "Data profil sudah sesuai, terima kasih admin",
  },
  {
    tag: "Program",
    tc: "caution",
    signal: "Tim kajian Hukum & HAM buka kolaborasi",
    lab: "Info Bidang",
    line: "Materi kajian bulanan siap diunduh...",
    rtag: "Bergabung",
    rc: "route",
    reply: "Boleh ikut gabung di sesi diskusi Jumat?",
  },
  {
    tag: "Keanggotaan",
    tc: "plain",
    signal: "Hendra mengajukan aktivasi akun portal PIKI",
    lab: "Portal Anggota",
    line: "Tautan aktivasi dan nomor KTA terkirim...",
    rtag: "Aktif",
    rc: "route",
    reply: "Sudah bisa login, QR KTA langsung terbaca",
  },
];

const CSS = `
@property --ph-alpha {
  syntax: "<number>";
  inherits: false;
  initial-value: 0;
}

.rch {
  --base: var(--background, #fbfbfb);
  --c1: #93c5fd;
  --c2: #60a5fa;
  --c3: #bfdbfe;
  --c4: #dbeafe;
  --ac: 11, 89, 161;
  --route2: #084580;
  --tint: rgba(11, 89, 161, 0.11);
  --rline-a: 0.16;
  --route: rgb(var(--ac));
  --panel: #ffffff;
  --panel-border: rgba(24, 24, 27, 0.08);
  --panel-shadow: 0 18px 40px -16px rgba(15, 23, 42, 0.28), 0 2px 6px -2px rgba(15, 23, 42, 0.08);
  --ink: var(--foreground, #27272a);
  --ink2: #52525b;
  --muted: var(--muted-foreground, #737373);
  --dome-core: #fbfbfb;
  --dome-mid: rgba(251, 251, 251, 0.88);
  --dome-edge: rgba(251, 251, 251, 0);
  --blob-opacity: 0.22;
  --beacon-ring: rgba(255, 255, 255, 0.72);
  --cbox-bg: rgba(255, 255, 255, 0.94);
  --ok-ring: #ffffff;
  --tg-caution-fg: #854d0e;
  --tg-caution-bg: #fef3c7;
  --tg-route-fg: #0b59a1;
  --tg-route-bg: #dbeafe;
  --tg-plain-fg: #3f3f46;
  --tg-plain-bg: #f4f4f5;
}

.dark .rch {
  --base: #090a0c;
  --c1: #1e3a5f;
  --c2: #173357;
  --c3: #1d406b;
  --c4: #142842;
  --ac: 59, 130, 246;
  --route2: #60a5fa;
  --tint: rgba(59, 130, 246, 0.18);
  --rline-a: 0.24;
  --route: rgb(var(--ac));
  --panel: #18191b;
  --panel-border: rgba(255, 255, 255, 0.08);
  --panel-shadow: 0 20px 44px -16px rgba(0, 0, 0, 0.72), 0 2px 8px -2px rgba(0, 0, 0, 0.45);
  --ink: var(--foreground, #e4e4e7);
  --ink2: #b4b8c0;
  --muted: var(--muted-foreground, #9ca0a8);
  --dome-core: #090a0c;
  --dome-mid: rgba(9, 10, 12, 0.78);
  --dome-edge: rgba(9, 10, 12, 0);
  --blob-opacity: 0.12;
  --beacon-ring: rgba(18, 19, 22, 0.88);
  --cbox-bg: rgba(24, 25, 27, 0.94);
  --ok-ring: #18191b;
  --tg-caution-fg: #fcd34d;
  --tg-caution-bg: rgba(245, 158, 11, 0.16);
  --tg-route-fg: #93c5fd;
  --tg-route-bg: rgba(59, 130, 246, 0.2);
  --tg-plain-fg: #d4d4d8;
  --tg-plain-bg: rgba(255, 255, 255, 0.08);
}

.rch, .rch * { box-sizing: border-box; }
.rch {
  position: relative;
  width: 100%;
  min-height: 100dvh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background: var(--base);
  color: var(--ink);
  -webkit-font-smoothing: antialiased;
}
.rch .bg {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: var(--base);
}
.rch .bg i {
  position: absolute;
  border-radius: 50%;
  filter: blur(88px);
  opacity: var(--blob-opacity);
  will-change: transform;
}
.dark .rch .bg i {
  filter: blur(128px);
}
.rch .b1 { left: -14%; top: 48%; width: 58%; height: 84%; background: var(--c1); animation: rch-d1 24s ease-in-out infinite alternate; }
.rch .b2 { left: 24%; top: 58%; width: 54%; height: 76%; background: var(--c2); animation: rch-d2 28s ease-in-out infinite alternate; }
.rch .b3 { right: -16%; top: 42%; width: 56%; height: 88%; background: var(--c3); animation: rch-d3 26s ease-in-out infinite alternate; }
.rch .b4 { left: 52%; top: 52%; width: 26%; height: 36%; background: var(--c4); animation: rch-d2 20s ease-in-out infinite alternate-reverse; }
.rch .dome {
  position: absolute;
  left: -28%;
  right: -28%;
  top: -52%;
  height: 112%;
  border-radius: 50%;
  background: radial-gradient(closest-side, var(--dome-core) 64%, var(--dome-mid) 78%, var(--dome-edge) 100%);
}
.rch .grain {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0.05;
  pointer-events: none;
}
@keyframes rch-d1 { to { transform: translate(9%, -7%) scale(1.08); } }
@keyframes rch-d2 { to { transform: translate(-8%, -5%) scale(1.1); } }
@keyframes rch-d3 { to { transform: translate(-7%, 6%) scale(1.06); } }

.rch .fx {
  position: absolute;
  z-index: 3;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.rch .hero {
  position: relative;
  z-index: 6;
  width: 100%;
  max-width: 960px;
  margin: 0 auto;
  padding: 5.5rem 1.25rem 0;
  text-align: center;
}
@media (min-width: 640px) {
  .rch .hero { padding: 6.25rem 2rem 0; }
}
@media (min-width: 1024px) {
  .rch .hero { padding: 5.75rem 2rem 0; }
}

.rch .kick {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ink2);
}
.rch .kick i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--route);
  box-shadow: 0 0 0 4px rgba(var(--ac), 0.18);
  flex-shrink: 0;
}

.rch h1 {
  margin: 14px 0 0;
  font-family: var(--font-sans), Inter, ui-sans-serif, system-ui, sans-serif;
  font-size: clamp(2.35rem, 5.6vw, 4.4rem);
  line-height: 1.08;
  letter-spacing: -0.035em;
  font-weight: 700;
  color: var(--ink);
}
.rch h1 .w { display: inline-block; }
.rch h1 em { font-style: normal; color: var(--route); }
.rch .ph {
  position: relative;
  display: inline;
  padding-inline: 0.06em;
  border-radius: 0.08em;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
  background-image: linear-gradient(
    rgba(var(--ac), var(--ph-alpha)),
    rgba(var(--ac), var(--ph-alpha))
  );
  background-repeat: no-repeat;
  background-position: 0 92%;
  background-size: 0% 0.3em;
}
.rch .ph.hit { animation: rch-mark 1.9s cubic-bezier(0.5, 0, 0.2, 1); }
.rch .ph.lit {
  --ph-alpha: var(--rline-a);
  background-size: 100% 0.3em;
}
@keyframes rch-mark {
  0% { background-size: 0% 0.3em; --ph-alpha: var(--rline-a); }
  28% { background-size: 100% 0.3em; --ph-alpha: var(--rline-a); }
  76% { background-size: 100% 0.3em; --ph-alpha: var(--rline-a); }
  100% { background-size: 100% 0.3em; --ph-alpha: 0; }
}

.rch .lead {
  max-width: 620px;
  margin: 16px auto 0;
  font-size: clamp(0.95rem, 1.4vw, 1.125rem);
  line-height: 1.62;
  color: var(--muted);
}

.rch .ctas {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 1rem 1.75rem;
  margin-top: 22px;
}

/* Preserved Metal Signet CTA button animations & style */
.rch .msc-roll { display: inline-flex; overflow: hidden; }
.rch .msc-roll > span {
  position: relative;
  display: inline-block;
  white-space: pre;
  transition: transform 520ms cubic-bezier(0.22, 1, 0.36, 1);
  transition-delay: calc(var(--i) * 18ms);
}
.rch .msc-roll > span::after {
  content: attr(data-c);
  position: absolute;
  left: 0;
  top: 100%;
}
.rch .msc-primary:hover .msc-roll > span,
.rch .msc-primary:focus-visible .msc-roll > span {
  transform: translateY(-100%);
}
.rch .msc-secondary .msc-arrow {
  transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1);
}
.rch .msc-secondary:hover .msc-arrow,
.rch .msc-secondary:focus-visible .msc-arrow {
  transform: translate(3px, -3px);
}
.rch .msc-secondary .msc-line {
  transform: scaleX(0.35);
  transform-origin: left;
  transition: transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms;
  opacity: 0.45;
}
.rch .msc-secondary:hover .msc-line,
.rch .msc-secondary:focus-visible .msc-line {
  transform: scaleX(1);
  opacity: 1;
}

/* Beacon & Compose stage */
.rch .stage-mid {
  position: relative;
  z-index: 5;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 24px;
  pointer-events: none;
}
.rch .beacon {
  width: 58px;
  height: 58px;
}
.rch .btile {
  width: 100%;
  height: 100%;
  padding: 5px;
  border-radius: 17px;
  background: #ffffff;
  display: grid;
  place-items: center;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    0 0 0 6px var(--beacon-ring),
    0 0 0 7px rgba(var(--ac), 0.14),
    0 16px 32px -12px rgba(15, 23, 42, 0.2);
}
.dark .rch .btile {
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    0 0 0 6px var(--beacon-ring),
    0 0 0 7px rgba(var(--ac), 0.22),
    0 18px 36px -12px rgba(0, 0, 0, 0.65);
}
.rch .compose {
  position: relative;
  height: 32px;
  margin-top: 12px;
  pointer-events: none;
}
.rch .cen {
  position: absolute;
  left: 50%;
  top: 0;
  transform: translateX(-50%);
  width: max-content;
}
.rch .cbox {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 30px;
  padding: 0 13px 0 5px;
  border-radius: 999px;
  background: var(--cbox-bg);
  color: var(--ink);
  border: 1px solid var(--panel-border);
  box-shadow: var(--panel-shadow);
  font-size: 12.5px;
  white-space: nowrap;
  opacity: 0;
  transform: scale(0.92) translateY(8px);
  transform-origin: 50% 0;
  will-change: transform, opacity;
  backdrop-filter: blur(10px);
}
.rch .cbox .lab {
  height: 20px;
  padding: 0 8px;
  border-radius: 999px;
  background: var(--tint);
  color: var(--route2);
  font: 500 11px/20px var(--font-geist-mono, ui-monospace, monospace);
}
.rch .caret {
  width: 1.5px;
  height: 14px;
  margin-left: -4px;
  background: var(--route);
  animation: rch-blink 1s steps(1) infinite;
}
@keyframes rch-blink { 50% { opacity: 0; } }

/* Crowd stage */
.rch .crowd {
  position: relative;
  z-index: 2;
  width: 100%;
  height: clamp(230px, 34vh, 340px);
  margin-top: 8px;
  flex-shrink: 0;
  pointer-events: none;
}
.rch .pw { position: absolute; left: 0; }
.rch .pe { width: 100%; height: 100%; will-change: transform; transform-origin: 50% 88%; }
.rch .hp { position: relative; width: 100%; height: 100%; }
.rch .pw img {
  display: block;
  width: 100%;
  height: 100%;
  transition: filter 0.45s, transform 0.5s cubic-bezier(0.3, 1.6, 0.5, 1);
}
.rch .ok {
  position: absolute;
  left: 64%;
  top: 8%;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--route);
  box-shadow: 0 0 0 2.5px var(--ok-ring), 0 6px 12px -4px rgba(var(--ac), 0.6);
  display: grid;
  place-items: center;
  transform: scale(0);
  transition: transform 0.45s cubic-bezier(0.3, 1.7, 0.5, 1);
}
.rch .ok svg { width: 13px; height: 13px; }
.rch .pw.done .ok { transform: scale(1); }

/* Floating speech/signal bubbles */
.rch .tip {
  position: absolute;
  z-index: 4;
  left: 0;
  top: 0;
  pointer-events: none;
  will-change: transform;
}
.rch .tip .cen {
  top: auto;
  bottom: 0;
  left: 0;
}
.rch .tbox {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 13px 0 7px;
  border-radius: 12px;
  background: var(--panel);
  color: var(--ink);
  border: 1px solid var(--panel-border);
  box-shadow: var(--panel-shadow);
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
  opacity: 0;
  transform: scale(0.92) translateY(8px);
  transform-origin: 50% 100%;
  will-change: transform, opacity;
}
.rch .tbox::after {
  content: "";
  position: absolute;
  left: 50%;
  bottom: -5px;
  width: 9px;
  height: 9px;
  margin-left: -5px;
  background: var(--panel);
  border-right: 1px solid var(--panel-border);
  border-bottom: 1px solid var(--panel-border);
  transform: rotate(45deg);
}
.rch .tbox.reply { font-weight: 500; }
.rch .tg {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 7px;
  border-radius: 6px;
  font-size: 11.5px;
  font-weight: 500;
}
.rch .tg.caution { color: var(--tg-caution-fg); background: var(--tg-caution-bg); }
.rch .tg.route { color: var(--tg-route-fg); background: var(--tg-route-bg); }
.rch .tg.plain { color: var(--tg-plain-fg); background: var(--tg-plain-bg); }

@media (max-width: 640px) {
  .rch .tbox {
    max-width: min(86vw, 310px);
    height: auto;
    min-height: 34px;
    padding: 6px 10px 6px 7px;
    white-space: normal;
    line-height: 1.3;
    font-size: 11.5px;
  }
  .rch .cbox {
    max-width: 90vw;
    font-size: 11.5px;
  }
  .rch .cbox .txt {
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

@media (prefers-reduced-motion: reduce) {
  .rch * { animation: none !important; transition: none !important; }
}
`;

interface CrowdPerson {
  el: HTMLDivElement;
  pe: HTMLElement;
  hp: HTMLElement;
  img: HTMLImageElement;
  t: number;
  depth: number;
  w: number;
  h: number;
  dir: number;
  speed: number;
  x: number;
  v: number;
  state: "walk" | "locked" | "read";
  reached: boolean;
  ph: number;
  f: number;
  bob: number;
  px: number;
}

interface ReachSlot {
  tip: HTMLDivElement;
  box: HTMLElement;
  p: CrowdPerson | null;
  d: Reach | null;
  t0: number;
  st: number;
  ly: number;
  hx: number;
  ty: number;
}

interface ComposeState {
  d: Reach;
  t0: number;
  n: number;
}

export interface ColdEmailCrowdHeroProps {
  eyebrow?: string;
  title?: string;
  highlight?: string;
  subtitle?: string;
  primary?: { label: string; href: string };
  secondary?: { label: string; href: string };
  beaconLogoSrc?: string;
  beaconLogoAlt?: string;
  data?: Reach[];
  className?: string;
}

function HeroActionLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  const isExternal = /^https?:\/\//i.test(href);
  return (
    <a
      href={href}
      className={className}
      target={isExternal ? "_blank" : undefined}
      rel={isExternal ? "noopener noreferrer" : undefined}
    >
      {children}
    </a>
  );
}

function splitWords(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}

export function ColdEmailCrowdHero({
  eyebrow = "Persatuan Intelegensia Kristen Indonesia",
  title = "Sistem Informasi",
  highlight = "KTA Digital",
  subtitle = "Platform keanggotaan terpadu — pendataan, verifikasi, dan administrasi organisasi secara digital.",
  primary = { label: "Daftar Anggota", href: "/register" },
  secondary = { label: "Masuk Portal", href: "/login" },
  beaconLogoSrc = "/logo1.png",
  beaconLogoAlt = "Logo PIKI",
  data = DEFAULT_PIKI_REACHES,
  className = "",
}: ColdEmailCrowdHeroProps) {
  const ref = useRef<HTMLDivElement>(null);

  const titleWords = splitWords(title);
  const highlightWords = splitWords(highlight);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    const $ = <T extends HTMLElement = HTMLElement>(s: string) =>
      root.querySelector(s) as T | null;

    const fxEl = $<HTMLCanvasElement>(".fx");
    const crowdEl = $(".crowd");
    const btileEl = $(".btile");
    const beaconNode = $(".beacon");
    const cboxEl = $(".cbox");
    const clabEl = $(".cbox .lab");
    const ctxtEl = $(".cbox .txt");
    if (
      !fxEl ||
      !crowdEl ||
      !btileEl ||
      !beaconNode ||
      !cboxEl ||
      !clabEl ||
      !ctxtEl
    ) {
      return;
    }

    const ctx2d = fxEl.getContext("2d");
    if (!ctx2d) return;

    const fx: HTMLCanvasElement = fxEl;
    const crowd: HTMLElement = crowdEl;
    const btile: HTMLElement = btileEl;
    const beaconEl: HTMLElement = beaconNode;
    const cbox: HTMLElement = cboxEl;
    const clab: HTMLElement = clabEl;
    const ctxt: HTMLElement = ctxtEl;
    const g: CanvasRenderingContext2D = ctx2d;

    const frozen =
      !!navigator.webdriver ||
      matchMedia("(prefers-reduced-motion: reduce)").matches;
    const A: typeof animate | null = frozen ? null : animate;

    let seed = frozen ? 11 : (Math.random() * 1e9) | 0;
    const rnd = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const ease = (k: number) =>
      k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

    const dpr = Math.min(devicePixelRatio || 1, 2);
    let W = root.clientWidth;
    let H = root.clientHeight;
    let BX = W / 2;
    let BY = 420;
    let TOP = 520;
    let BH = 320;

    let isDark = document.documentElement.classList.contains("dark");
    let AC = isDark ? "59, 130, 246" : "11, 89, 161";
    let COL = `rgb(${AC})`;
    let envelopeFill = isDark ? "#18191b" : "#ffffff";
    const al = (o: number) => `rgba(${AC},${o})`;

    const syncThemeColors = () => {
      isDark = document.documentElement.classList.contains("dark");
      const rawAc = getComputedStyle(root).getPropertyValue("--ac").trim();
      AC = rawAc || (isDark ? "59, 130, 246" : "11, 89, 161");
      COL = `rgb(${AC})`;
      envelopeFill = isDark ? "#18191b" : "#ffffff";
    };

    const measureLayout = () => {
      const rootRect = root.getBoundingClientRect();
      W = rootRect.width || root.clientWidth;
      H = rootRect.height || root.clientHeight;
      fx.width = Math.max(1, Math.round(W * dpr));
      fx.height = Math.max(1, Math.round(H * dpr));
      g.setTransform(dpr, 0, 0, dpr, 0, 0);

      const beaconRect = beaconEl.getBoundingClientRect();
      BX = beaconRect.left - rootRect.left + beaconRect.width / 2;
      BY = beaconRect.top - rootRect.top + beaconRect.height / 2;

      const crowdRect = crowd.getBoundingClientRect();
      TOP = crowdRect.top - rootRect.top;
      BH = crowdRect.height || 300;
    };

    syncThemeColors();
    measureLayout();
    const ro = new ResizeObserver(measureLayout);
    ro.observe(root);

    const fade = (p: CrowdPerson) => {
      const blur = Math.max(0, (74 - p.t) * 0.045).toFixed(2);
      if (isDark) {
        const opacity = (0.28 + 0.34 * p.depth).toFixed(2);
        return `invert(0.9) blur(${blur}px) opacity(${opacity})`;
      }
      return `blur(${blur}px) contrast(${(0.36 + 0.3 * p.depth).toFixed(2)}) brightness(${(
        1 /
        (0.68 + 0.15 * p.depth)
      ).toFixed(2)})`;
    };

    const activeFilter = (glowOpacity = 0) => {
      const base = isDark ? "invert(0.94) " : "";
      if (glowOpacity > 0) {
        return `${base}drop-shadow(0 0 ${glowOpacity > 0.5 ? 14 : 8}px ${al(glowOpacity)})`;
      }
      return isDark ? "invert(0.94)" : "none";
    };

    const P: CrowdPerson[] = [];
    crowd.innerHTML = "";

    function place(p: CrowdPerson, anywhere: boolean) {
      const isCompact = W < 640;
      const sizeScale = isCompact ? 0.74 : 1;
      p.t = 31 + rnd() * 54;
      p.depth = (p.t - 31) / 54;
      p.w = (140 + (p.t - 31.8) * 2.45) * sizeScale;
      p.h = p.w * 1.35;
      p.dir = rnd() < 0.5 ? 1 : -1;
      p.speed = 108 / (18 + rnd() * 32);
      p.x = anywhere ? -4 + rnd() * 108 : p.dir > 0 ? -10 : 110;
      p.v = 1;
      p.state = "walk";
      p.reached = false;
      p.ph = rnd() * 6.283;
      p.f = 1.5 + p.speed * 0.22;
      p.bob = 0;
      p.px = (p.x / 100) * W;
      p.el.className = "pw";
      p.el.style.cssText = `top:${p.t.toFixed(2)}%;width:${p.w.toFixed(1)}px;height:${p.h.toFixed(1)}px;z-index:${p.t | 0}`;
      p.img.src = PEEPS[(rnd() * PEEPS.length) | 0];
      p.img.style.filter = fade(p);
      p.img.style.transform = `scaleX(${p.dir})`;
    }

    const crowdCount = W < 640 ? 24 : 40;
    for (let i = 0; i < crowdCount; i++) {
      const el = document.createElement("div");
      el.innerHTML =
        '<div class="pe"><div class="hp"><img alt="" draggable="false" decoding="async"><i class="ok"><svg viewBox="0 0 24 24"><path fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg></i></div></div>';
      crowd.appendChild(el);
      const pe = el.firstChild as HTMLElement;
      const hp = pe.firstChild as HTMLElement;
      const img = el.querySelector("img") as HTMLImageElement;
      const p: CrowdPerson = {
        el,
        pe,
        hp,
        img,
        t: 0,
        depth: 0,
        w: 0,
        h: 0,
        dir: 1,
        speed: 0,
        x: 0,
        v: 1,
        state: "walk",
        reached: false,
        ph: 0,
        f: 1.5,
        bob: 0,
        px: 0,
      };
      place(p, true);
      P.push(p);
    }

    const themeObserver = new MutationObserver(() => {
      syncThemeColors();
      for (const p of P) {
        if (p.state === "walk") {
          p.img.style.filter = p.reached ? activeFilter(0.45) : fade(p);
        } else if (p.state === "read") {
          p.img.style.filter = activeFilter(0.6);
        } else {
          p.img.style.filter = activeFilter(0);
        }
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const head = (p: CrowdPerson): [number, number] => [
      p.px,
      TOP + (BH * p.t) / 100 - p.h / 2 + p.h * 0.3 + p.bob,
    ];

    /* Active reach slots — calm density so every bubble is easy to read */
    const slotCount = W < 640 ? 1 : 2;
    const S: ReachSlot[] = Array.from({ length: slotCount }, () => {
      const tip = document.createElement("div");
      tip.className = "tip";
      tip.innerHTML = '<div class="cen"><div class="tbox"></div></div>';
      root.appendChild(tip);
      return {
        tip,
        box: tip.querySelector(".tbox") as HTMLElement,
        p: null,
        d: null,
        t0: 0,
        st: 0,
        ly: 0,
        hx: 0,
        ty: 0,
      };
    });

    let comp: ComposeState | null = null;
    const pop = (el: HTMLElement, on: boolean) => {
      if (A) {
        A(
          el,
          on
            ? { scale: [0.92, 1], y: [8, 0], opacity: [0, 1] }
            : { scale: [1, 0.95], y: [0, -6], opacity: [1, 0] },
          on
            ? { duration: 0.48, ease: [0.22, 1, 0.36, 1] }
            : { duration: 0.34, ease: [0.4, 0, 0.2, 1] },
        );
      } else {
        el.style.transform = `scale(${on ? 1 : 0})`;
        el.style.opacity = on ? "1" : "0";
      }
    };

    const setBubbleContent = (
      box: HTMLElement,
      className: string,
      tagClass: string,
      tagText: string,
      bodyText: string,
    ) => {
      box.className = className;
      box.textContent = "";
      const badge = document.createElement("span");
      badge.className = `tg ${tagClass}`;
      badge.textContent = tagText;
      box.appendChild(badge);
      box.appendChild(document.createTextNode(bodyText));
    };

    const flip = (s: ReachSlot) => {
      const d = s.d;
      if (!d) return;
      const set = () =>
        setBubbleContent(s.box, "tbox reply", d.rc, d.rtag, `“${d.reply}”`);
      if (A) {
        A(
          s.box,
          { opacity: [1, 0], y: [0, -5], scale: [1, 0.97] },
          { duration: 0.24, ease: [0.4, 0, 1, 1] },
        ).then(() => {
          set();
          A(
            s.box,
            { opacity: [0, 1], y: [6, 0], scale: [0.97, 1] },
            { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
          );
        });
      } else {
        set();
      }
    };

    const hop = (p: CrowdPerson) => {
      if (A) {
        A(
          p.hp,
          { y: [0, -18, 0], scale: [1, 1.045, 1] },
          { duration: 0.72, ease: [0.22, 1, 0.36, 1] },
        );
      }
    };
    const bump = (k: number) => {
      if (A) {
        A(
          btile,
          { scale: [1, k, 1] },
          { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
        );
      }
    };
    const hit = (c: string) => {
      if (frozen) return;
      const e = $("." + c);
      if (!e) return;
      e.classList.remove("hit");
      void e.offsetWidth;
      e.classList.add("hit");
    };

    let side = 1;
    let di = 0;
    let nextAt = 0.6;

    function pick(): CrowdPerson | null {
      const act = S.filter((s) => s.p).map((s) => s.p!.px);
      const cx = W / 2;
      const minCenterDist = W < 640 ? 40 : 120;
      const minPeerDist = W < 640 ? 180 : 380;
      const ok = (p: CrowdPerson) => {
        if (p.state !== "walk" || p.reached || p.t < 47) return false;
        const f = p.px + ((p.dir * p.speed) / 100) * W * 2.4;
        return (
          p.px > W * 0.14 &&
          p.px < W * 0.86 &&
          f > W * 0.1 &&
          f < W * 0.9 &&
          Math.abs(p.px - cx) > minCenterDist &&
          act.every((a) => Math.abs(a - p.px) > minPeerDist)
        );
      };
      let c = P.filter(ok);
      const pref = c.filter((p) => (p.px - cx) * side > 0);
      if (pref.length) c = pref;
      if (!c.length) return null;
      side = -side;
      return c[(rnd() * c.length) | 0];
    }

    function start(now: number) {
      if (!data.length) return;
      const s = S.find((slot) => !slot.p);
      if (!s) {
        nextAt = now + 0.2;
        return;
      }
      const p = pick();
      if (!p) {
        nextAt = now + 0.3;
        return;
      }
      s.p = p;
      s.d = data[di++ % data.length];
      s.t0 = now;
      s.st = 0;
      s.ly = 0;
      nextAt = now + (W < 640 ? 5.6 : 4.8);
      p.state = "locked";
      p.el.style.zIndex = "200";
      p.img.style.filter = activeFilter(0);
      p.img.style.transform = `scaleX(${p.dir}) scale(1.07)`;
    }

    const envelope = (x: number, y: number, rot: number, sc: number) => {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.scale(sc, sc);
      g.globalAlpha = 1;
      g.setLineDash([]);
      g.shadowColor = al(0.55);
      g.shadowBlur = 16;
      g.fillStyle = envelopeFill;
      g.strokeStyle = COL;
      g.lineWidth = 2;
      g.lineJoin = "round";
      g.beginPath();
      g.roundRect(-15, -10.5, 30, 21, 4);
      g.fill();
      g.shadowBlur = 0;
      g.stroke();
      g.beginPath();
      g.moveTo(-12.5, -7.5);
      g.lineTo(0, 2.5);
      g.lineTo(12.5, -7.5);
      g.stroke();
      g.restore();
    };

    function drawReach(
      s: ReachSlot,
      a: number,
      now: number,
      hx: number,
      hy: number,
    ) {
      const p = s.p;
      if (!p) return;
      const P0 = [BX, BY];
      const P1 = [
        (P0[0] + hx) / 2,
        Math.min(BY, hy) - (26 + Math.abs(hx - P0[0]) * 0.07),
      ];
      const B = (u: number): [number, number] => {
        const v = 1 - u;
        return [
          v * v * P0[0] + 2 * v * u * P1[0] + u * u * hx,
          v * v * P0[1] + 2 * v * u * P1[1] + u * u * hy,
        ];
      };
      const seg = (u0: number, u1: number, n: number) => {
        g.beginPath();
        for (let i = 0; i <= n; i++) {
          const q = B(u0 + ((u1 - u0) * i) / n);
          if (i) g.lineTo(q[0], q[1]);
          else g.moveTo(q[0], q[1]);
        }
        g.stroke();
      };
      g.strokeStyle = COL;
      g.lineCap = "round";

      if (a < 5.6) {
        const R = p.w * 0.27;
        const k = Math.min(1, a / 0.65);
        const e = 1 - Math.pow(1 - k, 3);
        g.save();
        g.translate(hx, hy);
        g.rotate(now * 0.9);
        g.globalAlpha = 0.85 * k;
        g.lineWidth = 2;
        g.setLineDash([R * 0.5, R * 0.285]);
        g.beginPath();
        g.arc(0, 0, R * (2.1 - 1.1 * e), 0, 6.2832);
        g.stroke();
        g.restore();
      }
      if (a < 9.7) {
        g.save();
        g.lineWidth = 1.2;
        if (a < 5.6) {
          g.globalAlpha = 0.52;
          g.setLineDash([3, 6]);
          g.lineDashOffset = -now * 20;
          seg(0, Math.min(1, a / 0.75), 28);
        } else {
          g.globalAlpha = 0.32 * Math.min(1, (9.7 - a) / 0.55);
          seg(0, 1, 28);
        }
        g.restore();
      }
      if (a >= 4.6 && a < 5.6) {
        const u = ease((a - 4.6) / 1.0);
        g.save();
        g.shadowColor = al(0.75);
        g.shadowBlur = 14;
        for (let i = 0; i < 14; i++) {
          const u1 = u - (0.44 * i) / 14;
          const u0 = u - (0.44 * (i + 1)) / 14;
          if (u1 <= 0) break;
          const f = 1 - i / 14;
          g.globalAlpha = f * 0.2;
          g.lineWidth = 15 * f;
          seg(Math.max(0, u0), u1, 3);
          g.globalAlpha = f * 0.92;
          g.lineWidth = 5.5 * f + 1;
          seg(Math.max(0, u0), u1, 3);
        }
        g.restore();
        const q = B(u);
        const q2 = B(Math.min(1, u + 0.02));
        const dx = q2[0] - q[0];
        envelope(
          q[0],
          q[1],
          Math.atan2(q2[1] - q[1], Math.abs(dx) || 1e-6) *
            (dx >= 0 ? 1 : -1) *
            0.55,
          Math.min(1, (a - 4.6) / 0.2),
        );
      }
      if (a >= 5.6 && a < 6.4) {
        const k = (a - 5.6) / 0.8;
        const e = 1 - Math.pow(1 - k, 3);
        g.save();
        g.globalAlpha = 1 - k;
        g.lineWidth = 2.2;
        g.beginPath();
        g.arc(hx, hy, p.w * 0.2 + e * p.w * 0.32, 0, 6.2832);
        g.stroke();
        g.lineWidth = 1.8;
        for (let i = 0; i < 10; i++) {
          const an = (i / 10) * 6.2832 + s.t0;
          const r0 = p.w * 0.3 + e * p.w * 0.22;
          const r1 = r0 + 12 * (1 - k);
          g.beginPath();
          g.moveTo(hx + Math.cos(an) * r0, hy + Math.sin(an) * r0);
          g.lineTo(hx + Math.cos(an) * r1, hy + Math.sin(an) * r1);
          g.stroke();
        }
        g.restore();
      }
      if (a >= 8.6 && a < 9.45) {
        const u = 1 - ease((a - 8.6) / 0.85);
        g.save();
        for (let i = 0; i < 8; i++) {
          const u0 = u + (0.22 * i) / 8;
          const u1 = u + (0.22 * (i + 1)) / 8;
          if (u0 >= 1) break;
          g.globalAlpha = (1 - i / 8) * 0.7;
          g.lineWidth = 3 * (1 - i / 10);
          seg(u0, Math.min(1, u1), 3);
        }
        const q = B(u);
        g.globalAlpha = 1;
        g.shadowColor = al(0.8);
        g.shadowBlur = 12;
        g.fillStyle = COL;
        g.beginPath();
        g.arc(q[0], q[1], 6, 0, 6.2832);
        g.fill();
        g.shadowBlur = 0;
        g.fillStyle = "#fff";
        g.beginPath();
        g.arc(q[0], q[1], 2.4, 0, 6.2832);
        g.fill();
        g.restore();
      }
    }

    let mx = 0;
    let tmx = 0;
    const onMove = (e: PointerEvent) => {
      tmx = (e.clientX - root.getBoundingClientRect().left) / (W || 1) - 0.5;
    };
    window.addEventListener("pointermove", onMove);

    function tick(now: number, dt: number, draw: boolean) {
      mx += (tmx - mx) * Math.min(1, dt * 4);
      for (const p of P) {
        const tv = p.state === "walk" ? 1 : p.state === "locked" ? 0.45 : 0;
        p.v += (tv - p.v) * Math.min(1, dt * 5);
        p.x += p.dir * p.speed * p.v * dt;
        if ((p.x > 111 || p.x < -11) && p.state === "walk") place(p, false);
        const s = Math.sin(now * Math.PI * p.f + p.ph);
        p.bob = -Math.abs(s) * (1.5 + 2.5 * p.depth) * p.v;
        p.px = (p.x / 100) * W - mx * p.depth * W * 0.02;
        if (draw) {
          p.pe.style.transform = `translate3d(${(p.px - p.w / 2).toFixed(1)}px,${(
            -p.h / 2 +
            p.bob
          ).toFixed(1)}px,0) rotate(${(s * 0.7 * p.v).toFixed(2)}deg)`;
        }
      }
      if (now >= nextAt) start(now);
      if (draw) g.clearRect(0, 0, W, H);

      for (const s of S) {
        if (!s.p || !s.d) continue;
        const a = now - s.t0;
        const p = s.p;
        const d = s.d;
        if (s.st < 1 && a >= 0.8) {
          s.st = 1;
          setBubbleContent(s.box, "tbox", d.tc, d.tag, d.signal);
          pop(s.box, true);
        }
        if (s.st < 2 && a >= 2.5) {
          s.st = 2;
          comp = { d, t0: now, n: -1 };
          clab.textContent = d.lab;
          ctxt.textContent = "";
          pop(cbox, true);
        }
        if (s.st < 3 && a >= 4.6) {
          s.st = 3;
          if (comp && comp.d === d) {
            pop(cbox, false);
            comp = null;
          }
          bump(1.12);
          hit("p1");
        }
        if (s.st < 4 && a >= 5.6) {
          s.st = 4;
          p.state = "read";
          p.reached = true;
          p.img.style.filter = activeFilter(0.6);
          hop(p);
        }
        if (s.st < 5 && a >= 6.2) {
          s.st = 5;
          flip(s);
          hit("p2");
        }
        if (s.st < 6 && a >= 9.45) {
          s.st = 6;
          bump(1.08);
          p.el.classList.add("done");
        }
        if (s.st < 7 && a >= 10.5) {
          s.st = 7;
          pop(s.box, false);
          p.state = "walk";
          p.el.style.zIndex = String(p.t | 0);
          p.img.style.transform = `scaleX(${p.dir})`;
          p.img.style.filter = activeFilter(0.45);
        }
        if (a >= 11.1) {
          s.p = null;
          s.d = null;
          continue;
        }
        if (draw) {
          const [hx, hy] = head(p);
          s.hx = hx;
          s.ty = hy - p.h * 0.21 - 14;
          let lift = 0;
          for (const o of S) {
            if (
              o !== s &&
              o.p &&
              o.t0 < s.t0 &&
              Math.abs(o.hx - hx) < 350 &&
              Math.abs(o.ty - s.ty) < 46
            ) {
              lift = -46;
            }
          }
          s.ly += (lift - s.ly) * Math.min(1, dt * 8);
          const clampedX = Math.max(
            Math.min(W - 140, hx),
            Math.min(140, W / 2),
          );
          s.tip.style.transform = `translate(${(W < 640 ? W / 2 : clampedX).toFixed(1)}px,${(
            s.ty + s.ly
          ).toFixed(1)}px)`;
          drawReach(s, a, now, hx, hy);
        }
      }

      if (comp) {
        const L = comp.d.line;
        const n = Math.ceil(Math.min(1, (now - comp.t0) / 1.45) * L.length);
        if (n !== comp.n) {
          comp.n = n;
          ctxt.textContent = L.slice(0, n);
        }
      }
    }

    let raf = 0;
    if (frozen) {
      let i = 0;
      for (; i < 1800; i++) {
        tick(i / 60, 1 / 60, false);
        if (
          i > 300 &&
          S.filter((s) => s.p).length > 0 &&
          S.some((s) => s.p && i / 60 - s.t0 > 5.05 && i / 60 - s.t0 < 5.15)
        ) {
          break;
        }
      }
      tick(i / 60, 0, true);
      $(".p1")?.classList.add("lit");
    } else {
      animate(
        root.querySelectorAll("h1 .w"),
        { opacity: [0, 1], y: [24, 0], filter: ["blur(8px)", "blur(0px)"] },
        { duration: 0.85, ease: [0.2, 0.7, 0.2, 1], delay: stagger(0.07) },
      );
      animate(
        root.querySelectorAll(".kick,.lead,.ctas"),
        { opacity: [0, 1], y: [14, 0] },
        {
          duration: 0.75,
          ease: [0.2, 0.7, 0.2, 1],
          delay: stagger(0.09, { startDelay: 0.2 }),
        },
      );
      animate(
        btile,
        { scale: [0, 1] },
        { type: "spring", stiffness: 300, damping: 16, delay: 0.55 },
      );
      animate(crowd, { opacity: [0, 1] }, { duration: 0.85 });

      let last = performance.now();
      let elapsed = 0;
      const loop = (ms: number) => {
        const dt = Math.min(0.25, Math.max(0, (ms - last) / 1000));
        last = ms;
        elapsed += dt;
        tick(elapsed, dt, true);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("pointermove", onMove);
      S.forEach((s) => s.tip.remove());
      crowd.innerHTML = "";
    };
  }, [data]);

  return (
    <section ref={ref} className={cn("rch", className)}>
      <style>{CSS}</style>
      <div className="bg" aria-hidden="true">
        <i className="b1" />
        <i className="b2" />
        <i className="b3" />
        <i className="b4" />
        <div className="dome" />
        <svg className="grain">
          <filter id="rch-n">
            <feTurbulence
              type="fractalNoise"
              baseFrequency=".8"
              numOctaves={2}
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#rch-n)" />
        </svg>
      </div>

      {/* Top editorial content + preserved CTA styles & animations */}
      <div className="hero">
        {eyebrow ? <span className="kick">{eyebrow}</span> : null}

        <h1>
          <span className="ph p1">
            {titleWords.map((word, idx) => (
              <span key={`t-${idx}-${word}`}>
                <span className="w">{word}</span>
                {idx < titleWords.length - 1 ? " " : ""}
              </span>
            ))}
          </span>{" "}
          {highlightWords.length > 0 ? (
            <span className="ph p2">
              <em>
                {highlightWords.map((word, idx) => (
                  <span key={`h-${idx}-${word}`}>
                    <span className="w">{word}</span>
                    {idx < highlightWords.length - 1 ? " " : ""}
                  </span>
                ))}
              </em>
            </span>
          ) : null}
        </h1>

        {subtitle ? <p className="lead">{subtitle}</p> : null}

        <div className="ctas">
          {primary?.label ? (
            <HeroActionLink
              href={primary.href || "/register"}
              className="msc-primary inline-flex items-center rounded-[8px] bg-foreground px-5 py-3 text-[14px] font-medium text-background outline-none transition-opacity hover:opacity-92 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <span className="sr-only">{primary.label}</span>
              <span className="msc-roll" aria-hidden="true">
                {Array.from(primary.label).map((c, i) => (
                  <span
                    key={i}
                    data-c={c}
                    style={{ "--i": i } as CSSProperties}
                  >
                    {c}
                  </span>
                ))}
              </span>
            </HeroActionLink>
          ) : null}

          {secondary?.label ? (
            <HeroActionLink
              href={secondary.href || "/login"}
              className="msc-secondary relative inline-flex items-center gap-1.5 pb-1 text-[14px] font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background rounded-xs"
            >
              {secondary.label}
              <ArrowUpRight
                className="msc-arrow h-4 w-4"
                strokeWidth={1.8}
                aria-hidden="true"
              />
              <span
                aria-hidden="true"
                className="msc-line absolute inset-x-0 bottom-0 h-px bg-current"
              />
            </HeroActionLink>
          ) : null}
        </div>

        {/* Central PIKI Beacon + Live Typing Pill */}
        <div className="stage-mid" aria-hidden="true">
          <div className="beacon">
            <div className="btile">
              <Image
                src={beaconLogoSrc}
                alt={beaconLogoAlt}
                width={48}
                height={48}
                className="size-[46px] object-contain"
              />
            </div>
          </div>

          <div className="compose">
            <div className="cen">
              <div className="cbox">
                <span className="lab" />
                <span className="txt" />
                <i className="caret" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Animated Crowd & Canvas Beams */}
      <div className="crowd" aria-hidden="true" />
      <canvas className="fx" aria-hidden="true" />
    </section>
  );
}

export default ColdEmailCrowdHero;
