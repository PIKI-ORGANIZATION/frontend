"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Rotate3d } from "lucide-react";
import type * as ThreeNS from "three";
import { cn } from "@/lib/utils";

/* A hero / call to action with the brand mark as a real 3D object: extruded,
   bevelled metal that turns slowly on its own and can be turned by hand.
   After a swipe the speed runs out into the idle turn and the tilt settles.

   Swap the mark: pass any SVG with filled shapes as `symbol`, for example
   the file of your own logo. It is centred and sized to the box whatever its
   viewBox, holes stay holes. Stroked icons have no area to extrude, outline
   their strokes first (Object to Path, Outline Stroke).

   `finish` picks the metal: polished silver, bead blasted black or anodized
   in any `color`. A switch under the mark flips between that metal and
   black; with black the box turns light, because black on black vanishes.

   three.js loads with import() only when the box comes near the screen.
   Until then, and for good without WebGL, the flat mark stands in the same
   place, so nothing jumps when the canvas takes over. With reduced motion
   the mark rests and only turns while it is dragged. */

export type MetalSignetFinish = "polished" | "black" | "anodized";

export type MetalSignetCtaProps = {
  /** SVG markup with filled shapes. */
  symbol?: string;
  finish?: MetalSignetFinish;
  /** Tint of the anodized finish. */
  color?: string;
  /** Thickness relative to the mark's width, 0.02 to 0.2. */
  depth?: number;
  tone?: "dark" | "light";
  /** Accessible name of the mark. */
  label?: string;
  kicker?: string;
  headline?: string;
  accent?: string;
  body?: string;
  primary?: { label: string; href: string };
  secondary?: { label: string; href: string };
  facts?: string[];
  dragHint?: string;
  headingAs?: "h1" | "h2";
  className?: string;
  cardClassName?: string;
};

// A four pointed star with drawn in sides: the long concave faces carry the
// reflections, the points catch the light as it turns.
const DEFAULT_SYMBOL = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><path d="M80 0C86 52 108 74 160 80C108 86 86 108 80 160C74 108 52 86 0 80C52 74 74 52 80 0Z"/></svg>`;

// No colour of its own: the second line takes the grey of the metal.
const ACCENT = "#a8adb5";
const EASE = [0.22, 1, 0.36, 1] as const;

const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#g)'/></svg>",
)}")`;

// Rest pose: turned a little away and tipped back, so the bevels catch light
// from the first frame on.
const REST_TILT = -0.16;
const REST_TURN = -0.55;
// About one turn in 24 s.
const IDLE_SPEED = 0.26;
const DRAG_GAIN = 0.01;
const MAX_TILT = 1.1;

const LOOK_NAME: Record<MetalSignetFinish, string> = {
  polished: "Chrome",
  black: "Black",
  anodized: "Anodized",
};

// Small metal chips for the switch. Empty means: use the anodized colour.
const SWATCH: Record<MetalSignetFinish, string> = {
  polished:
    "linear-gradient(135deg, #f7f8f9 0%, #9da2a8 48%, #eceef0 62%, #6f747a 100%)",
  black: "linear-gradient(135deg, #5a5d62 0%, #2a2c30 55%, #121315 100%)",
  anodized: "",
};

const FLAT_COLOR: Record<MetalSignetFinish, string> = {
  polished: "#a9aaac",
  black: "#303033",
  anodized: "",
};

function CtaActionLink({
  href,
  className,
  style,
  children,
}: {
  href: string;
  className?: string;
  style?: CSSProperties;
  children: React.ReactNode;
}) {
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={className} style={style}>
        {children}
      </Link>
    );
  }
  const isExternal = /^https?:\/\//i.test(href);
  return (
    <a
      href={href}
      className={className}
      style={style}
      target={isExternal ? "_blank" : undefined}
      rel={isExternal ? "noopener noreferrer" : undefined}
    >
      {children}
    </a>
  );
}

export function MetalSignetCta({
  symbol = DEFAULT_SYMBOL,
  finish = "polished",
  color = "#0b59a1",
  depth = 0.07,
  tone = "dark",
  label = "PIKI",
  kicker = "Persatuan Intelegensia Kristen Indonesia",
  headline = "Sistem Informasi",
  accent = "KTA Digital",
  body = "Platform keanggotaan terpadu — pendataan, verifikasi, dan administrasi organisasi secara digital.",
  primary = { label: "Daftar Anggota", href: "/register" },
  secondary = { label: "Masuk Portal", href: "/login" },
  facts = [
    "Berdiri sejak 1963",
    "Terintegrasi DPP · DPD · DPC",
    "KTA Digital QR Resmi",
  ],
  dragHint = "Geser untuk memutar",
  headingAs = "h2",
  className,
  cardClassName,
}: MetalSignetCtaProps) {
  const reduce = !!useReducedMotion();
  // The switch under the mark: the chosen metal and black. Black on a dark
  // box would vanish, so with black the box turns light.
  const [look, setLook] = useState<MetalSignetFinish>(finish);
  const looks: MetalSignetFinish[] =
    finish === "black" ? ["polished", "black"] : [finish, "black"];
  const dark = look === "black" ? false : tone === "dark";
  const ink = dark ? "#f4f4f2" : "#111113";

  // Same props in every render, only the values change: dropping them once
  // the motion setting arrives would leave the server's opacity 0 behind.
  const reveal = (i: number) => ({
    initial: reduce ? (false as const) : { opacity: 0, y: 18 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.25 },
    transition: reduce
      ? { duration: 0 }
      : { duration: 0.8, ease: EASE, delay: 0.08 * i },
  });

  const HeadingTag = headingAs === "h1" ? motion.h1 : motion.h2;

  return (
    <section
      className={cn(
        "w-full bg-background px-3 py-16 sm:px-6 md:py-24",
        className,
      )}
    >
      <style>{`
        .msc-roll { display: inline-flex; overflow: hidden; }
        .msc-roll > span { position: relative; display: inline-block; white-space: pre; transition: transform 520ms cubic-bezier(0.22,1,0.36,1); transition-delay: calc(var(--i) * 18ms); }
        .msc-roll > span::after { content: attr(data-c); position: absolute; left: 0; top: 100%; }
        .msc-primary:hover .msc-roll > span, .msc-primary:focus-visible .msc-roll > span { transform: translateY(-100%); }
        .msc-secondary .msc-arrow { transition: transform 420ms cubic-bezier(0.22,1,0.36,1); }
        .msc-secondary:hover .msc-arrow, .msc-secondary:focus-visible .msc-arrow { transform: translate(3px,-3px); }
        .msc-secondary .msc-line { transform: scaleX(0.35); transform-origin: left; transition: transform 520ms cubic-bezier(0.22,1,0.36,1), opacity 300ms; opacity: 0.45; }
        .msc-secondary:hover .msc-line, .msc-secondary:focus-visible .msc-line { transform: scaleX(1); opacity: 1; }
        .msc-flat svg { width: 100%; height: 100%; display: block; }
        .msc-tone { transition: color 700ms cubic-bezier(0.22,1,0.36,1), background-color 700ms cubic-bezier(0.22,1,0.36,1); }
        .msc-look { position: relative; display: inline-flex; align-items: center; gap: 8px; padding: 7px 12px 7px 8px; border-radius: 7px; font-size: 12.5px; cursor: pointer; transition: color 300ms; }
        .msc-look:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
        .msc-flat svg * { fill: currentColor; stroke: none; }
        @media (prefers-reduced-motion: reduce) {
          .msc-roll > span, .msc-secondary .msc-arrow, .msc-secondary .msc-line, .msc-tone { transition: none; }
        }
      `}</style>

      <div
        className={cn(
          "msc-tone relative mx-auto w-full max-w-[1240px] overflow-hidden rounded-[18px] ring-1 ring-black/[0.06] md:rounded-[22px] dark:ring-white/[0.06]",
          cardClassName,
        )}
        style={{ backgroundColor: dark ? "#0c0c0e" : "#e6e6e3", color: ink }}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 md:[background-size:110px_110px]"
          style={{
            backgroundImage: GRAIN,
            opacity: dark ? 0.2 : 0.12,
            mixBlendMode: dark ? "screen" : "multiply",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background: dark
              ? "radial-gradient(55% 70% at 78% 40%, rgba(255,255,255,0.07), transparent 70%)"
              : "radial-gradient(55% 70% at 78% 40%, rgba(255,255,255,0.55), transparent 70%)",
          }}
        />

        <div className="relative grid items-center gap-10 px-6 py-12 sm:px-10 md:grid-cols-[1.08fr_0.92fr] md:gap-6 md:px-14 md:py-20 lg:px-20 lg:py-24">
          <div className="order-2 md:order-1">
            {kicker ? (
              <motion.p
                {...reveal(0)}
                className="msc-tone text-[13px] tracking-[0.02em]"
                style={{
                  color: dark
                    ? "rgba(244,244,242,0.55)"
                    : "rgba(17,17,19,0.55)",
                }}
              >
                {kicker}
              </motion.p>
            ) : null}

            <HeadingTag
              {...reveal(1)}
              className="mt-4 max-w-[14ch] text-[2.45rem] font-medium leading-[1.04] tracking-[-0.025em] sm:text-5xl md:mt-5 lg:text-[4.25rem]"
            >
              {headline}{" "}
              {accent ? (
                <span
                  className="msc-tone"
                  style={{ color: dark ? ACCENT : "#5d636c" }}
                >
                  {accent}
                </span>
              ) : null}
            </HeadingTag>

            {body ? (
              <motion.p
                {...reveal(2)}
                className="msc-tone mt-5 max-w-[44ch] text-[15px] leading-relaxed md:mt-6 md:text-[17px]"
                style={{
                  color: dark
                    ? "rgba(244,244,242,0.68)"
                    : "rgba(17,17,19,0.64)",
                }}
              >
                {body}
              </motion.p>
            ) : null}

            <motion.div
              {...reveal(3)}
              className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4 md:mt-9"
            >
              {primary?.label ? (
                <CtaActionLink
                  href={primary.href || "/register"}
                  className="msc-primary msc-tone inline-flex items-center rounded-[8px] px-5 py-3 text-[14px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                  style={{
                    backgroundColor: dark ? "#f4f4f2" : "#111113",
                    color: dark ? "#111113" : "#f4f4f2",
                  }}
                >
                  <span className="sr-only">{primary.label}</span>
                  <span className="msc-roll" aria-hidden>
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
                </CtaActionLink>
              ) : null}

              {secondary?.label ? (
                <CtaActionLink
                  href={secondary.href || "/login"}
                  className="msc-secondary relative inline-flex items-center gap-1.5 pb-1 text-[14px] font-medium outline-none"
                >
                  {secondary.label}
                  <ArrowUpRight
                    className="msc-arrow h-4 w-4"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span
                    aria-hidden
                    className="msc-line absolute inset-x-0 bottom-0 h-px bg-current"
                  />
                </CtaActionLink>
              ) : null}
            </motion.div>

            {facts.length > 0 && (
              <motion.ul
                {...reveal(4)}
                className="msc-tone mt-10 flex flex-wrap gap-x-6 gap-y-2 text-[13px] md:mt-12"
                style={{
                  color: dark
                    ? "rgba(244,244,242,0.45)"
                    : "rgba(17,17,19,0.5)",
                }}
              >
                {facts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </motion.ul>
            )}
          </div>

          <div className="order-1 flex flex-col items-center md:order-2">
            <TurningSignet
              symbol={symbol}
              finish={look}
              color={color}
              depth={depth}
              label={label}
              reduce={reduce}
            />
            <div
              role="radiogroup"
              aria-label="Material finish"
              className="msc-tone mt-4 inline-flex gap-1 rounded-[9px] p-1 md:mt-6"
              style={{
                backgroundColor: dark
                  ? "rgba(255,255,255,0.06)"
                  : "rgba(17,17,19,0.06)",
              }}
            >
              {looks.map((f) => {
                const on = look === f;
                return (
                  <button
                    key={f}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setLook(f)}
                    className="msc-look"
                    style={{
                      color: on
                        ? ink
                        : dark
                          ? "rgba(244,244,242,0.5)"
                          : "rgba(17,17,19,0.5)",
                    }}
                  >
                    {on && (
                      <motion.span
                        layoutId="msc-look-pill"
                        aria-hidden
                        className="absolute inset-0 rounded-[7px]"
                        style={{
                          backgroundColor: dark
                            ? "rgba(255,255,255,0.1)"
                            : "#ffffff",
                        }}
                        transition={
                          reduce ? { duration: 0 } : { duration: 0.45, ease: EASE }
                        }
                      />
                    )}
                    <span
                      aria-hidden
                      className="relative h-3.5 w-3.5 rounded-full"
                      style={{
                        background: SWATCH[f] === "" ? color : SWATCH[f],
                      }}
                    />
                    <span className="relative">{LOOK_NAME[f]}</span>
                  </button>
                );
              })}
            </div>
            <p
              className="msc-tone mt-3 inline-flex items-center gap-1.5 text-[12px]"
              style={{
                color: dark
                  ? "rgba(244,244,242,0.38)"
                  : "rgba(17,17,19,0.42)",
              }}
            >
              <Rotate3d className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
              {dragHint}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function TurningSignet({
  symbol,
  finish,
  color,
  depth,
  label,
  reduce,
}: {
  symbol: string;
  finish: MetalSignetFinish;
  color: string;
  depth: number;
  label: string;
  reduce: boolean;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneKey = `${symbol}|${color}|${depth}|${reduce}`;
  const [readyKey, setReadyKey] = useState("");
  const ready = readyKey === sceneKey;
  const sceneRef = useRef<Scene | null>(null);
  // Read at build time only; later changes go through setFinish below.
  const finishRef = useRef(finish);

  useEffect(() => {
    finishRef.current = finish;
    sceneRef.current?.setFinish(finish);
  }, [finish]);

  useEffect(() => {
    const box = boxRef.current;
    const stage = stageRef.current;
    if (!box || !stage) return;

    let cancelled = false;

    const hasWebGL = () => {
      try {
        const probe = document.createElement("canvas");
        const gl = probe.getContext("webgl2");
        if (!gl) return false;
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        return true;
      } catch {
        return false;
      }
    };

    const start = async () => {
      if (!hasWebGL()) return;
      const [THREE, { SVGLoader }, { toCreasedNormals }] = await Promise.all([
        import("three"),
        import("three/addons/loaders/SVGLoader.js"),
        import("three/addons/utils/BufferGeometryUtils.js"),
      ]);
      if (cancelled) return;
      try {
        sceneRef.current = buildScene(
          THREE,
          SVGLoader,
          toCreasedNormals,
          box,
          stage,
          {
            symbol,
            finish: finishRef.current,
            color,
            depth: Math.max(0.02, Math.min(0.2, depth)),
            reduce,
            onReady: () => {
              if (!cancelled) setReadyKey(sceneKey);
            },
          },
        );
      } catch (error) {
        console.warn("MetalSignetCta: could not build the mark", error);
      }
    };

    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        near.disconnect();
        void start();
      },
      { rootMargin: "400px 0px" },
    );
    near.observe(box);

    return () => {
      cancelled = true;
      near.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [symbol, color, depth, reduce, sceneKey]);

  return (
    <div
      ref={boxRef}
      role="img"
      aria-label={label}
      className="relative aspect-square w-[min(58vw,230px)] select-none md:w-[min(32vw,360px)]"
    >
      <div
        aria-hidden
        className="msc-flat absolute inset-[12.5%] transition-opacity duration-500 motion-reduce:transition-none"
        style={{ color: FLAT_COLOR[finish] || color, opacity: ready ? 0 : 1 }}
        dangerouslySetInnerHTML={{ __html: symbol }}
      />
      <div
        ref={stageRef}
        className="absolute inset-0 cursor-grab transition-opacity duration-500 active:cursor-grabbing motion-reduce:transition-none"
        style={{ opacity: ready ? 1 : 0, touchAction: "pan-y" }}
      />
    </div>
  );
}

type SVGLoaderClass =
  typeof import("three/addons/loaders/SVGLoader.js").SVGLoader;
type CreaseFn =
  typeof import("three/addons/utils/BufferGeometryUtils.js").toCreasedNormals;

type Scene = { dispose: () => void; setFinish: (f: MetalSignetFinish) => void };

function buildScene(
  THREE: typeof ThreeNS,
  SVGLoader: SVGLoaderClass,
  toCreasedNormals: CreaseFn,
  box: HTMLDivElement,
  stage: HTMLDivElement,
  opts: {
    symbol: string;
    finish: MetalSignetFinish;
    color: string;
    depth: number;
    reduce: boolean;
    onReady: () => void;
  },
): Scene {
  // Parse first: a mark without shapes leaves the flat stand-in in place.
  const parsed = new SVGLoader().parse(opts.symbol);
  const filled = parsed.paths.filter((p) => {
    const style = (p.userData as { style?: { fill?: string } } | undefined)
      ?.style;
    return style?.fill !== "none";
  });
  const shapes = (filled.length ? filled : parsed.paths).flatMap((p) =>
    SVGLoader.createShapes(p),
  );
  if (!shapes.length) throw new Error("no filled shapes in symbol");

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  const canvas = renderer.domElement;
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.display = "block";
  canvas.style.touchAction = "pan-y";
  stage.append(canvas);

  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item);
    return item;
  };

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  // The mark is 2.9 units across and fills about three quarters of the
  // square, which leaves room for the corners when it is tipped by hand.
  camera.position.set(0, 0, 6.3);

  // Polished metal shows nothing but its surroundings, so it gets a small
  // photo studio to reflect: soft boxes of unequal size with feathered edges.
  const env = keep(makeStudio(THREE, renderer));
  scene.environment = env.texture;

  // Black and anodized need some direct light for their bevels and walls.
  const lights = new THREE.Group();
  scene.add(lights);
  const addLight = (
    c: number,
    intensity: number,
    x: number,
    y: number,
    z: number,
  ) => {
    const l = new THREE.DirectionalLight(c, intensity);
    l.position.set(x, y, z);
    lights.add(l);
  };
  addLight(0xfffaf5, 2.4, -3.5, 4.5, 3);
  addLight(0xe6efff, 1.65, 4, 1.2, -1.8);
  addLight(0xffffff, 0.62, -1, -3, 2);
  addLight(0xffffff, 0.9, -3, 2, -3);

  // Surface maps. At this size 256 to 512 px already resolve below a pixel.
  let seed = 9821;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const toTexture = (c: HTMLCanvasElement, srgb = false) => {
    const t = keep(new THREE.CanvasTexture(c));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = anisotropy;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  // Fine directional grain, like long machining marks.
  const streakMap = (
    size: number,
    fn: (row: number, streak: number, noise: number) => number,
  ) => {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d")!;
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      const row = rnd() - 0.5;
      let streak = row;
      for (let x = 0; x < size; x++) {
        streak = 0.987 * streak + 0.013 * (rnd() - 0.5);
        const v = Math.max(0, Math.min(255, fn(row, streak, rnd() - 0.5)));
        const i = (y * size + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return toTexture(c);
  };
  // Irregular micro pits for the bead blasted black: relief and a faint
  // albedo change, not glitter.
  const beadMaps = (size: number) => {
    const k = size / 1024;
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d")!;
    const img = ctx.createImageData(size, size);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 128 + (rnd() - 0.5) * 42;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const dots = Math.round(23500 * k * k);
    for (let i = 0; i < dots; i++) {
      const x = rnd() * size;
      const y = rnd() * size;
      const r = Math.max(0.5, (0.55 + Math.pow(rnd(), 1.7) * 2.15) * k);
      const v = Math.floor(30 + rnd() * 195);
      ctx.fillStyle = `rgba(${v},${v},${v},${0.28 + rnd() * 0.54})`;
      ctx.beginPath();
      ctx.ellipse(
        x,
        y,
        r,
        r * (0.68 + rnd() * 0.55),
        rnd() * Math.PI,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    const albedo = document.createElement("canvas");
    albedo.width = albedo.height = size;
    const actx = albedo.getContext("2d")!;
    const a = actx.createImageData(size, size);
    const h = ctx.getImageData(0, 0, size, size).data;
    for (let i = 0; i < a.data.length; i += 4) {
      const v = Math.max(153, Math.min(255, 219 + (h[i] - 128) * 0.65));
      a.data[i] = a.data[i + 1] = a.data[i + 2] = v;
      a.data[i + 3] = 255;
    }
    actx.putImageData(a, 0, 0);
    return { height: toTexture(c), albedo: toTexture(albedo, true) };
  };

  const physical = (p: ThreeNS.MeshPhysicalMaterialParameters) =>
    keep(new THREE.MeshPhysicalMaterial(p));

  // Faces first, then bevels and side walls, a touch lighter so the edge reads.
  // Every finish is built up front, so switching is a swap, not a rebuild.
  const bead = beadMaps(512);
  const micro = streakMap(256, (r, s, n) => 128 + 2 * r + 2 * s + 14 * n);
  const rough = streakMap(256, (r, s, n) => 235 + 3 * r + 3 * s + 11 * n);
  // Anodized aluminium: the colour sits in the oxide, so the metal stays
  // fully reflective but satin, and the walls go a shade lighter.
  const tint = new THREE.Color(opts.color);
  const finishes: Record<MetalSignetFinish, ThreeNS.Material[]> = {
    black: [
      physical({
        color: 0x303236,
        map: bead.albedo,
        metalness: 0.38,
        roughness: 0.57,
        bumpMap: bead.height,
        bumpScale: 0.009,
        envMapIntensity: 1.05,
        specularIntensity: 0.78,
      }),
      physical({
        color: 0x45484d,
        map: bead.albedo,
        metalness: 0.45,
        roughness: 0.48,
        bumpMap: bead.height,
        bumpScale: 0.008,
        envMapIntensity: 1.12,
        specularIntensity: 0.85,
      }),
    ],
    anodized: [
      physical({
        color: tint,
        metalness: 1,
        roughness: 0.3,
        roughnessMap: rough,
        bumpMap: micro,
        bumpScale: 0.0003,
        envMapIntensity: 1.15,
      }),
      physical({
        color: tint.clone().lerp(new THREE.Color(0xffffff), 0.12),
        metalness: 1,
        roughness: 0.26,
        roughnessMap: rough,
        bumpMap: micro,
        bumpScale: 0.0003,
        envMapIntensity: 1.2,
      }),
    ],
    polished: [
      physical({
        color: 0xf2f3f4,
        metalness: 1,
        roughness: 0.115,
        roughnessMap: rough,
        bumpMap: micro,
        bumpScale: 0.0002,
        envMapIntensity: 1.06,
      }),
      physical({
        color: 0xe9ebed,
        metalness: 1,
        roughness: 0.14,
        roughnessMap: rough,
        bumpMap: micro,
        bumpScale: 0.00022,
        envMapIntensity: 1.08,
      }),
    ],
  };

  // Measure the mark in its own units, whatever the viewBox, then extrude
  // with depth and bevel in proportion to its size.
  const bounds = new THREE.Box2();
  for (const shape of shapes) {
    for (const p of shape.getPoints(8)) bounds.expandByPoint(p);
  }
  const size =
    Math.max(bounds.max.x - bounds.min.x, bounds.max.y - bounds.min.y) || 1;
  const cx = (bounds.min.x + bounds.max.x) / 2;
  const cy = (bounds.min.y + bounds.max.y) / 2;
  const thickness = size * opts.depth;
  const bevel = size * 0.0045;
  const unit = 2.9 / size;

  const model = new THREE.Group();
  scene.add(model);
  const meshes: ThreeNS.Mesh[] = [];
  for (const shape of shapes) {
    // Fine curve steps, then normals that stay smooth along a curved wall
    // and break only at real edges.
    const geo = keep(
      toCreasedNormals(
        new THREE.ExtrudeGeometry(shape, {
          depth: thickness,
          bevelEnabled: true,
          bevelThickness: bevel,
          bevelSize: bevel * 0.88,
          bevelSegments: 10,
          curveSegments: 96,
          steps: 1,
        }),
        Math.PI / 5,
      ),
    );
    geo.translate(-cx, -cy, -thickness / 2);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) / size, uv.getY(i) / size);
    uv.needsUpdate = true;
    geo.scale(unit, unit, unit);
    // SVG y points down.
    geo.rotateX(Math.PI);
    const mesh = new THREE.Mesh(geo, finishes[opts.finish]);
    meshes.push(mesh);
    model.add(mesh);
  }

  // ---- Motion -------------------------------------------------------------
  const idleSpeed = opts.reduce ? 0 : IDLE_SPEED;
  let tilt = REST_TILT;
  let turn = REST_TURN;
  let targetTilt = tilt;
  let targetTurn = turn;
  let speed = idleSpeed;
  let dragging = false;
  let dragSpeed = 0;
  let lastX = 0;
  let lastY = 0;
  let lastMoveAt = 0;
  model.rotation.set(tilt, turn, 0);

  let onScreen = true;
  let running = false;
  let last = 0;

  const settled = () =>
    !dragging &&
    speed === 0 &&
    Math.abs(targetTilt - tilt) < 1e-4 &&
    Math.abs(targetTurn - turn) < 1e-4 &&
    Math.abs(REST_TILT - targetTilt) < 1e-4;

  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!dragging) {
      speed += (idleSpeed - speed) * (1 - Math.exp(-dt * 1.8));
      if (Math.abs(speed - idleSpeed) < 1e-4) speed = idleSpeed;
      targetTurn += speed * dt;
      targetTilt += (REST_TILT - targetTilt) * (1 - Math.exp(-dt * 2.4));
    }
    const follow = 1 - Math.exp(-dt * 11);
    tilt += (targetTilt - tilt) * follow;
    turn += (targetTurn - turn) * follow;
    model.rotation.set(tilt, turn, 0);
    renderer.render(scene, camera);
    if (settled()) stop();
  };

  function run() {
    if (running || !onScreen || document.hidden) return;
    running = true;
    last = performance.now();
    renderer.setAnimationLoop(frame);
  }
  function stop() {
    if (!running) return;
    running = false;
    renderer.setAnimationLoop(null);
  }
  const renderOnce = () => renderer.render(scene, camera);

  const resize = () => {
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderOnce();
  };
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(box);
  resize();

  const seen = new IntersectionObserver((entries) => {
    onScreen = entries.some((e) => e.isIntersecting);
    if (onScreen) run();
    else stop();
  });
  seen.observe(box);
  const onVisibility = () => (document.hidden ? stop() : run());
  document.addEventListener("visibilitychange", onVisibility);

  // ---- Drag -----------------------------------------------------------------
  const onDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragging = true;
    dragSpeed = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    lastMoveAt = performance.now();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* dragging works without capture */
    }
    run();
  };
  const onMove = (e: PointerEvent) => {
    if (!dragging) return;
    const now = performance.now();
    const dx = (e.clientX - lastX) * DRAG_GAIN;
    const dy = (e.clientY - lastY) * DRAG_GAIN;
    targetTurn += dx;
    // Touch only gets here for horizontal swipes (pan-y), so tilting is a
    // mouse thing in practice.
    targetTilt = Math.max(-MAX_TILT, Math.min(MAX_TILT, targetTilt + dy));
    const dtMove = Math.max((now - lastMoveAt) / 1000, 1 / 240);
    // Smoothed, so one jittery last event does not decide the throw.
    dragSpeed = dragSpeed * 0.6 + (dx / dtMove) * 0.4;
    lastX = e.clientX;
    lastY = e.clientY;
    lastMoveAt = now;
  };
  const onUp = () => {
    if (!dragging) return;
    dragging = false;
    // A pause before letting go means no throw.
    const idleFor = (performance.now() - lastMoveAt) / 1000;
    const throwSpeed = idleFor > 0.12 ? 0 : dragSpeed;
    speed = opts.reduce ? 0 : Math.max(-6, Math.min(6, throwSpeed));
    run();
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("lostpointercapture", onUp);

  const setFinish = (f: MetalSignetFinish) => {
    // Black and anodized need some direct light for their bevels and walls.
    lights.visible = f !== "polished";
    for (const m of meshes) m.material = finishes[f];
    renderOnce();
  };
  setFinish(opts.finish);
  opts.onReady();
  run();

  const dispose = () => {
    stop();
    sizeObserver.disconnect();
    seen.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    canvas.removeEventListener("pointerdown", onDown);
    canvas.removeEventListener("pointermove", onMove);
    canvas.removeEventListener("pointerup", onUp);
    canvas.removeEventListener("pointercancel", onUp);
    canvas.removeEventListener("lostpointercapture", onUp);
    for (const d of disposables) d.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
  return { dispose, setFinish };
}

/** Renders the studio once into an equirectangular target and turns it into
 *  a prefiltered environment map. */
function makeStudio(THREE: typeof ThreeNS, renderer: ThreeNS.WebGLRenderer) {
  const width = 1024;
  const target = new THREE.WebGLRenderTarget(width, width / 2, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    stencilBuffer: false,
    generateMipmaps: false,
  });
  target.texture.mapping = THREE.EquirectangularReflectionMapping;
  target.texture.colorSpace = THREE.LinearSRGBColorSpace;
  const shader = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 vUv;
const float PI=3.141592653589793;
// A rounded rectangular diffuser seen from the centre, with a soft edge.
float softbox(vec3 d,vec3 n,vec2 halfSize,float roll,float feather){
  n=normalize(n);float facing=dot(d,n);if(facing<=0.)return 0.;
  vec3 u=normalize(cross(vec3(0.,1.,0.),n));vec3 v=cross(n,u);
  vec2 p=vec2(dot(d,u),dot(d,v))/facing;
  float c=cos(roll),s=sin(roll);p=mat2(c,-s,s,c)*p;
  vec2 q=abs(p)-(halfSize-vec2(feather));
  float dist=length(max(q,0.))+min(max(q.x,q.y),0.)-feather;
  float edge=1.-smoothstep(-feather*.6,feather*.8,dist);
  float falloff=1.-.25*dot(p/halfSize,p/halfSize);
  return edge*clamp(falloff,.55,1.);
}
void main(){
  float phi=(vUv.x-.5)*2.*PI;float lat=(vUv.y-.5)*PI;
  vec3 d=vec3(cos(phi)*cos(lat),sin(lat),sin(phi)*cos(lat));
  vec3 l=vec3(.055,.059,.066)+vec3(.10,.105,.112)*smoothstep(-.9,.8,d.y);
  // Broad key, a narrow strip, overhead diffuser, side and rear bounce.
  l+=vec3(3.15,3.18,3.2)*softbox(d,vec3(-.65,.42,.84),vec2(.47,.64),-.22,.075);
  l+=vec3(2.9,2.94,3.0)*softbox(d,vec3(.72,.22,.67),vec2(.16,.62),.33,.034);
  l+=vec3(1.5,1.52,1.55)*softbox(d,vec3(.14,.98,.12),vec2(.82,.36),.18,.12);
  l+=vec3(.85,.88,.91)*softbox(d,vec3(-.96,-.22,-.18),vec2(.38,.50),.21,.14);
  l+=vec3(2.6,2.62,2.66)*softbox(d,vec3(.45,.29,-.9),vec2(.43,.61),-.24,.06);
  l+=vec3(1.6,1.63,1.65)*softbox(d,vec3(-.54,.16,-.85),vec2(.14,.65),.48,.04);
  l+=vec3(.37,.39,.42)*softbox(d,vec3(.2,-.86,.46),vec2(.82,.40),-.1,.19);
  gl_FragColor=vec4(l,1.);
}`,
  });
  const room = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shader);
  quad.frustumCulled = false;
  room.add(quad);
  const previous = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  renderer.render(room, new THREE.Camera());
  renderer.setRenderTarget(previous);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromEquirectangular(target.texture);
  pmrem.dispose();
  quad.geometry.dispose();
  shader.dispose();
  target.dispose();
  return envMap;
}
