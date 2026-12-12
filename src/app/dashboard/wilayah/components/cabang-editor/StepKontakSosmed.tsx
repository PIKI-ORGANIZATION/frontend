"use client";

import React, { useState } from "react";
import { ChevronDown, Globe, Mail, Phone } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { CabangFieldKey, CabangFormErrors, CabangFormState } from "./types";

interface StepKontakSosmedProps {
  state: CabangFormState;
  errors: CabangFormErrors;
  onFieldChange: <K extends keyof CabangFormState>(
    key: K,
    val: CabangFormState[K],
  ) => void;
  onFieldBlur: (field: CabangFieldKey) => void;
}

/** Langkah 2: Email resmi, No. WhatsApp, serta Media Sosial (opsional, collapsible). */
export function StepKontakSosmed({
  state,
  errors,
  onFieldChange,
  onFieldBlur,
}: StepKontakSosmedProps) {
  const hasAnySocial = Boolean(
    state.instagram.trim() || state.facebook.trim() || state.youtube.trim(),
  );
  const [showSocials, setShowSocials] = useState<boolean>(hasAnySocial);

  return (
    <div className="space-y-5">
      <fieldset className="space-y-4">
        <legend className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Kontak Resmi Cabang
        </legend>

        <div className="space-y-1.5">
          <Label
            htmlFor="cabang-email"
            className="text-sm font-medium text-foreground"
          >
            Email Resmi Cabang <span className="text-destructive">*</span>
          </Label>
          <p id="cabang-email-hint" className="text-xs text-muted-foreground">
            Digunakan untuk korespondensi publik pada halaman profil cabang.
          </p>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="cabang-email"
              name="email"
              type="email"
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="dpd.jambi@piki.or.id"
              value={state.email}
              onChange={(e) => onFieldChange("email", e.target.value)}
              onBlur={() => onFieldBlur("email")}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={
                errors.email
                  ? "cabang-email-hint cabang-email-error"
                  : "cabang-email-hint"
              }
              required
              className="h-10 pl-9 text-sm"
            />
          </div>
          {errors.email && (
            <p
              id="cabang-email-error"
              role="alert"
              className="text-xs text-destructive"
            >
              {errors.email}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="cabang-nowa"
            className="text-sm font-medium text-foreground"
          >
            No. WhatsApp <span className="text-destructive">*</span>
          </Label>
          <p id="cabang-nowa-hint" className="text-xs text-muted-foreground">
            Gunakan format 08... atau +628... tanpa huruf.
          </p>
          <div className="relative">
            <Phone
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="cabang-nowa"
              name="noWa"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+6281234567890"
              value={state.noWa}
              onChange={(e) => onFieldChange("noWa", e.target.value)}
              onBlur={() => onFieldBlur("noWa")}
              aria-invalid={Boolean(errors.noWa)}
              aria-describedby={
                errors.noWa
                  ? "cabang-nowa-hint cabang-nowa-error"
                  : "cabang-nowa-hint"
              }
              required
              className="h-10 pl-9 text-sm"
            />
          </div>
          {errors.noWa && (
            <p
              id="cabang-nowa-error"
              role="alert"
              className="text-xs text-destructive"
            >
              {errors.noWa}
            </p>
          )}
        </div>
      </fieldset>

      {/* Progressive disclosure untuk Media Sosial (Opsional) */}
      <div className="rounded-xl border border-border/80 bg-muted/20">
        <button
          type="button"
          aria-expanded={showSocials}
          aria-controls="cabang-socials-panel"
          onClick={() => setShowSocials((prev) => !prev)}
          className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-xl"
        >
          <div className="flex items-center gap-2.5">
            <Globe
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-medium text-foreground">
                Media Sosial{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  (Opsional)
                </span>
              </p>
              <p className="text-xs text-muted-foreground">
                Tambahkan akun Instagram, Facebook, atau YouTube resmi cabang.
              </p>
            </div>
          </div>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
              showSocials && "rotate-180",
            )}
            aria-hidden="true"
          />
        </button>

        {showSocials && (
          <div
            id="cabang-socials-panel"
            className="space-y-3.5 border-t border-border/70 px-4 py-4"
          >
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="cabang-ig"
                  className="text-xs font-medium text-foreground"
                >
                  Instagram
                </Label>
                <Input
                  id="cabang-ig"
                  name="instagram"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="@piki_jambi"
                  value={state.instagram}
                  onChange={(e) => onFieldChange("instagram", e.target.value)}
                  className="h-9 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="cabang-fb"
                  className="text-xs font-medium text-foreground"
                >
                  Facebook
                </Label>
                <Input
                  id="cabang-fb"
                  name="facebook"
                  placeholder="PIKI Jambi"
                  value={state.facebook}
                  onChange={(e) => onFieldChange("facebook", e.target.value)}
                  className="h-9 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="cabang-yt"
                className="text-xs font-medium text-foreground"
              >
                YouTube
              </Label>
              <Input
                id="cabang-yt"
                name="youtube"
                placeholder="Channel PIKI Jambi"
                value={state.youtube}
                onChange={(e) => onFieldChange("youtube", e.target.value)}
                className="h-9 text-sm"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
