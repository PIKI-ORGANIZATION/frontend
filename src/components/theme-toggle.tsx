"use client";

import * as React from "react";
import { Moon, Sun, Monitor } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  DEFAULT_THEME_TRANSITION_DURATION,
  DEFAULT_THEME_TRANSITION_EASING,
  useAnimatedThemeTransition,
  type TransitionVariant,
} from "@/components/ui/animated-theme-toggler";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type ThemeOption = "light" | "dark" | "system";

interface ThemeToggleProps {
  variant?: "default" | "dropdown";
  triggerClassName?: string;
  transitionDuration?: number;
  transitionEasing?: string;
  transitionVariant?: TransitionVariant;
}

export function ThemeToggle({
  variant = "default",
  triggerClassName,
  transitionDuration = DEFAULT_THEME_TRANSITION_DURATION,
  transitionEasing = DEFAULT_THEME_TRANSITION_EASING,
  transitionVariant = "circle",
}: ThemeToggleProps) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const runThemeTransition = useAnimatedThemeTransition({
    duration: transitionDuration,
    easing: transitionEasing,
    variant: transitionVariant,
  });

  const [mounted, setMounted] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(timer);
  }, []);

  const handleSelectTheme = React.useCallback(
    (nextTheme: ThemeOption, originElement?: HTMLElement | null) => {
      const prefersDark =
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches;

      const nextIsDark =
        nextTheme === "dark" || (nextTheme === "system" && prefersDark);
      const currentIsDark =
        typeof document !== "undefined"
          ? document.documentElement.classList.contains("dark")
          : resolvedTheme === "dark";

      // Jika warna tampilan tidak berubah (mis. sudah light lalu pilih system yang juga light),
      // cukup perbarui preferensi tema tanpa memicu animasi view-transition kosong.
      if (nextIsDark === currentIsDark) {
        setTheme(nextTheme);
        return;
      }

      runThemeTransition({
        originElement,
        applyTheme: () => {
          document.documentElement.classList.toggle("dark", nextIsDark);
          document.documentElement.classList.toggle("light", !nextIsDark);
          document.documentElement.style.colorScheme = nextIsDark
            ? "dark"
            : "light";
          setMenuOpen(false);
          setTheme(nextTheme);
        },
      });
    },
    [resolvedTheme, runThemeTransition, setTheme],
  );

  if (!mounted) {
    return (
      <div
        className={cn(
          "h-9 w-9 rounded-lg",
          triggerClassName && "rounded-full",
        )}
      />
    );
  }

  if (variant === "dropdown") {
    return (
      <TooltipProvider delay={120} closeDelay={0}>
        <Tooltip disabled={menuOpen}>
          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <TooltipTrigger
              delay={120}
              render={
                <DropdownMenuTrigger
                  render={
                    <Button
                      ref={triggerRef}
                      variant="outline"
                      size="icon"
                      className={cn(
                        "h-9 w-9 border-border/50 bg-muted/50 rounded-lg cursor-pointer",
                        triggerClassName,
                      )}
                    />
                  }
                />
              }
            >
              <Sun className="h-[1.1rem] w-[1.1rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-[1.1rem] w-[1.1rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
              <span className="sr-only">Toggle theme</span>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={8}>
              <span>Ubah tema</span>
            </TooltipContent>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => handleSelectTheme("light", triggerRef.current)}
                className="cursor-pointer"
              >
                <Sun className="mr-2 h-4 w-4" />
                <span>Light</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleSelectTheme("dark", triggerRef.current)}
                className="cursor-pointer"
              >
                <Moon className="mr-2 h-4 w-4" />
                <span>Dark</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleSelectTheme("system", triggerRef.current)}
                className="cursor-pointer"
              >
                <Monitor className="mr-2 h-4 w-4" />
                <span>System</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <div className="px-24">
      <div className="w-fit inline-flex items-center p-0.5 bg-muted/50 rounded-lg border border-border/50 backdrop-blur-sm">
        <button
          type="button"
          onClick={(e) => handleSelectTheme("light", e.currentTarget)}
          className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-[12px] font-semibold transition-all duration-300 cursor-pointer  ${
            theme === "light"
              ? "bg-background text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Sun className="h-3 w-3" strokeWidth={2.5} />
          Light
        </button>

        <button
          type="button"
          onClick={(e) => handleSelectTheme("dark", e.currentTarget)}
          className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-[12px] font-semibold transition-all duration-300 cursor-pointer  ${
            theme === "dark"
              ? "bg-background text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Moon className="h-3 w-3" strokeWidth={2.5} />
          Dark
        </button>

        <button
          type="button"
          onClick={(e) => handleSelectTheme("system", e.currentTarget)}
          className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-[12px] font-semibold transition-all duration-300 cursor-pointer  ${
            theme === "system"
              ? "bg-background text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Monitor className="h-3 w-3" strokeWidth={2.5} />
          System
        </button>
      </div>
    </div>
  );
}
