"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Moon, Sun } from "lucide-react"
import { flushSync } from "react-dom"

import { cn } from "@/lib/utils"

export type TransitionVariant =
  | "circle"
  | "square"
  | "triangle"
  | "diamond"
  | "hexagon"
  | "rectangle"
  | "star"

export const DEFAULT_THEME_TRANSITION_DURATION = 900
export const DEFAULT_THEME_TRANSITION_EASING = "cubic-bezier(0.45, 0, 0.15, 1)"

export interface AnimatedThemeTransitionOptions {
  /** Duration of the theme transition animation in milliseconds. */
  duration?: number
  /** CSS timing function for the clip-path reveal. */
  easing?: string
  /**
   * Shape used for the view-transition clip-path reveal.
   * @default "circle"
   */
  variant?: TransitionVariant
  /** When true, the transition expands from the viewport center instead of the trigger center. */
  fromCenter?: boolean
}

interface RunThemeTransitionParams {
  originElement?: HTMLElement | null
  applyTheme: () => void
}

interface AnimatedThemeTogglerProps
  extends React.ComponentPropsWithoutRef<"button">,
    AnimatedThemeTransitionOptions {
  /**
   * Controlled theme value. When provided, the parent owns persistence
   * (e.g. `next-themes`) and this component will not write to localStorage.
   */
  theme?: "light" | "dark"
  /** Called on toggle. Pair with `theme` for controlled usage. */
  onThemeChange?: (theme: "light" | "dark") => void
}

function polygonCollapsed(point: string, vertexCount: number): string {
  const pairs = Array.from({ length: vertexCount }, () => point).join(", ")
  return `polygon(${pairs})`
}

// All coordinates are percentages of the snapshot reference box: Chrome 150
// renders absolute px clip-path coordinates on ::view-transition-new(root)
// unscaled on fractional display scales (e.g. Windows 150%) for the first
// transition after load, so px values land at the wrong position (#989).
function getThemeTransitionClipPaths(
  variant: TransitionVariant,
  cx: number,
  cy: number,
  maxRadius: number,
  viewportWidth: number,
  viewportHeight: number
): [string, string] {
  const toX = (x: number) => `${(x / viewportWidth) * 100}%`
  const toY = (y: number) => `${(y / viewportHeight) * 100}%`
  const point = (x: number, y: number) => `${toX(x)} ${toY(y)}`
  // circle() percentage radii resolve against hypot(w, h) / sqrt(2) of the reference box.
  const toRadius = (r: number) =>
    `${(r / (Math.hypot(viewportWidth, viewportHeight) / Math.SQRT2)) * 100}%`

  switch (variant) {
    case "circle":
      return [
        `circle(0% at ${point(cx, cy)})`,
        `circle(${toRadius(maxRadius)} at ${point(cx, cy)})`,
      ]
    case "square": {
      const halfW = Math.max(cx, viewportWidth - cx)
      const halfH = Math.max(cy, viewportHeight - cy)
      const halfSide = Math.max(halfW, halfH) * 1.05
      const end = [
        point(cx - halfSide, cy - halfSide),
        point(cx + halfSide, cy - halfSide),
        point(cx + halfSide, cy + halfSide),
        point(cx - halfSide, cy + halfSide),
      ].join(", ")
      return [polygonCollapsed(point(cx, cy), 4), `polygon(${end})`]
    }
    case "triangle": {
      const scale = maxRadius * 2.2
      const dx = (Math.sqrt(3) / 2) * scale
      const verts = [
        point(cx, cy - scale),
        point(cx + dx, cy + 0.5 * scale),
        point(cx - dx, cy + 0.5 * scale),
      ].join(", ")
      return [polygonCollapsed(point(cx, cy), 3), `polygon(${verts})`]
    }
    case "diamond": {
      // Slightly larger than the view-transition circle radius so axis-aligned coverage matches the circle reveal.
      const R = maxRadius * Math.SQRT2
      const end = [
        point(cx, cy - R),
        point(cx + R, cy),
        point(cx, cy + R),
        point(cx - R, cy),
      ].join(", ")
      return [polygonCollapsed(point(cx, cy), 4), `polygon(${end})`]
    }
    case "hexagon": {
      const R = maxRadius * Math.SQRT2
      const verts: string[] = []
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 3
        verts.push(point(cx + R * Math.cos(a), cy + R * Math.sin(a)))
      }
      return [
        polygonCollapsed(point(cx, cy), 6),
        `polygon(${verts.join(", ")})`,
      ]
    }
    case "rectangle": {
      const halfW = Math.max(cx, viewportWidth - cx)
      const halfH = Math.max(cy, viewportHeight - cy)
      const end = [
        point(cx - halfW, cy - halfH),
        point(cx + halfW, cy - halfH),
        point(cx + halfW, cy + halfH),
        point(cx - halfW, cy + halfH),
      ].join(", ")
      return [polygonCollapsed(point(cx, cy), 4), `polygon(${end})`]
    }
    case "star": {
      // Small overscan so the last frames never leave a 1px seam before the transition group ends.
      const R = maxRadius * Math.SQRT2 * 1.03
      const innerRatio = 0.42
      const starPolygon = (radius: number) => {
        const verts: string[] = []
        for (let i = 0; i < 5; i++) {
          const outerA = -Math.PI / 2 + (i * 2 * Math.PI) / 5
          verts.push(
            point(
              cx + radius * Math.cos(outerA),
              cy + radius * Math.sin(outerA)
            )
          )
          const innerA = outerA + Math.PI / 5
          verts.push(
            point(
              cx + radius * innerRatio * Math.cos(innerA),
              cy + radius * innerRatio * Math.sin(innerA)
            )
          )
        }
        return `polygon(${verts.join(", ")})`
      }
      const startR = Math.max(2, R * 0.025)
      return [starPolygon(startR), starPolygon(R)]
    }
    default:
      return [
        `circle(0% at ${point(cx, cy)})`,
        `circle(${toRadius(maxRadius)} at ${point(cx, cy)})`,
      ]
  }
}

export function useAnimatedThemeTransition({
  duration = DEFAULT_THEME_TRANSITION_DURATION,
  easing = DEFAULT_THEME_TRANSITION_EASING,
  variant = "circle",
  fromCenter = false,
}: AnimatedThemeTransitionOptions = {}) {
  const isTransitioningRef = useRef(false)
  const activeAnimRef = useRef<Animation | null>(null)

  const cancelAnim = useCallback(() => {
    activeAnimRef.current?.cancel()
    activeAnimRef.current = null
  }, [])

  useEffect(() => {
    return () => {
      cancelAnim()
      if (!isTransitioningRef.current) return
      isTransitioningRef.current = false
      const root = document.documentElement
      if (root.dataset.magicuiThemeVt !== "active") return
      delete root.dataset.magicuiThemeVt
      root.style.removeProperty("--magicui-theme-toggle-vt-duration")
      root.style.removeProperty("--magicui-theme-toggle-vt-easing")
      root.style.removeProperty("--magicui-theme-vt-clip-from")
    }
  }, [cancelAnim])

  const runThemeTransition = useCallback(
    ({ originElement, applyTheme }: RunThemeTransitionParams) => {
      if (
        isTransitioningRef.current ||
        document.documentElement.dataset.magicuiThemeVt === "active"
      ) {
        return
      }

      let applied = false
      const applyOnce = () => {
        if (applied) return
        applied = true
        applyTheme()
      }

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches

      // innerWidth/innerHeight (not visualViewport): percentages must resolve
      // against the snapshot reference box, which includes classic scrollbars.
      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight

      if (
        prefersReducedMotion ||
        typeof document.startViewTransition !== "function" ||
        viewportWidth <= 0 ||
        viewportHeight <= 0
      ) {
        applyOnce()
        return
      }

      let x = viewportWidth / 2
      let y = viewportHeight / 2
      if (!fromCenter && originElement) {
        const { top, left, width, height } =
          originElement.getBoundingClientRect()
        if (width > 0 || height > 0) {
          x = left + width / 2
          y = top + height / 2
        }
      }

      const maxRadius =
        Math.hypot(
          Math.max(x, viewportWidth - x),
          Math.max(y, viewportHeight - y)
        ) * 1.02

      const clipPath = getThemeTransitionClipPaths(
        variant,
        x,
        y,
        maxRadius,
        viewportWidth,
        viewportHeight
      )

      const resolvedEasing = variant === "star" ? "linear" : easing
      const root = document.documentElement
      root.dataset.magicuiThemeVt = "active"
      root.style.setProperty(
        "--magicui-theme-toggle-vt-duration",
        `${duration}ms`
      )
      root.style.setProperty(
        "--magicui-theme-toggle-vt-easing",
        resolvedEasing
      )
      // Pin the collapsed clip-path via CSS so Firefox does not paint the new
      // theme unclipped between snapshot and the ready.then() JS animation.
      root.style.setProperty("--magicui-theme-vt-clip-from", clipPath[0])

      const cleanup = () => {
        isTransitioningRef.current = false
        delete root.dataset.magicuiThemeVt
        root.style.removeProperty("--magicui-theme-toggle-vt-duration")
        root.style.removeProperty("--magicui-theme-toggle-vt-easing")
        root.style.removeProperty("--magicui-theme-vt-clip-from")
        cancelAnim()
      }

      isTransitioningRef.current = true
      let transition: ReturnType<Document["startViewTransition"]>
      try {
        transition = document.startViewTransition(() => {
          flushSync(applyOnce)
        })
      } catch {
        cleanup()
        applyOnce()
        return
      }

      if (typeof transition?.finished?.finally === "function") {
        transition.finished.finally(cleanup).catch(() => {})
      } else {
        cleanup()
      }

      const ready = transition?.ready
      if (ready && typeof ready.then === "function") {
        ready
          .then(() => {
            if (!isTransitioningRef.current) return
            const anim = document.documentElement.animate(
              {
                clipPath,
              },
              {
                duration,
                // Star: linear avoids easing overshoot that fights polygon interpolation at t→1; VT group duration is synced above.
                easing: resolvedEasing,
                fill: "forwards",
                pseudoElement: "::view-transition-new(root)",
              }
            )
            activeAnimRef.current = anim
          })
          .catch(() => {})
      }
    },
    [variant, fromCenter, duration, easing, cancelAnim]
  )

  return runThemeTransition
}

export const AnimatedThemeToggler = ({
  className,
  duration = DEFAULT_THEME_TRANSITION_DURATION,
  easing = DEFAULT_THEME_TRANSITION_EASING,
  variant,
  fromCenter = false,
  theme,
  onThemeChange,
  onClick,
  children,
  ...props
}: AnimatedThemeTogglerProps) => {
  const shape = variant ?? "circle"
  const isControlled = theme !== undefined
  const [internalIsDark, setInternalIsDark] = useState(false)
  const isDark = isControlled ? theme === "dark" : internalIsDark
  const buttonRef = useRef<HTMLButtonElement>(null)

  const runThemeTransition = useAnimatedThemeTransition({
    duration,
    easing,
    variant: shape,
    fromCenter,
  })

  useEffect(() => {
    if (isControlled) return

    const updateTheme = () => {
      setInternalIsDark(document.documentElement.classList.contains("dark"))
    }

    updateTheme()

    const observer = new MutationObserver(updateTheme)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    })

    return () => observer.disconnect()
  }, [isControlled])

  const toggleTheme = useCallback(() => {
    const button = buttonRef.current
    if (!button) return

    runThemeTransition({
      originElement: button,
      applyTheme: () => {
        const newTheme = !isDark
        // Always sync the class synchronously so the View Transitions API
        // snapshots the new theme inside the startViewTransition callback.
        document.documentElement.classList.toggle("dark", newTheme)
        if (isControlled) {
          onThemeChange?.(newTheme ? "dark" : "light")
        } else {
          setInternalIsDark(newTheme)
          try {
            localStorage.setItem("theme", newTheme ? "dark" : "light")
          } catch {
            // Ignore storage access errors (e.g. private browsing or restricted iframes).
          }
        }
      },
    })
  }, [runThemeTransition, isDark, isControlled, onThemeChange])

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      onClick?.(event)
      if (event.defaultPrevented) return
      toggleTheme()
    },
    [onClick, toggleTheme]
  )

  return (
    <button
      type="button"
      aria-pressed={isDark}
      {...props}
      ref={buttonRef}
      onClick={handleClick}
      className={cn(className)}
    >
      {children ?? (
        <>
          {isDark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
          <span className="sr-only">Toggle dark mode</span>
        </>
      )}
    </button>
  )
}
