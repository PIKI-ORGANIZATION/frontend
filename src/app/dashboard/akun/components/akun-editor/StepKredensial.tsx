"use client";

import React from "react";
import { Check, Copy, Eye, EyeOff, Info, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { dashboardInputClass } from "@/components/dashboard/ui/dashboard-primitives";
import type { AkunItem } from "@/features/akun/types";
import type { AkunFieldKey, AkunFormErrors, AkunFormState } from "./types";

interface StepKredensialProps {
  akun: AkunItem | null;
  isEditing: boolean;
  state: AkunFormState;
  errors: AkunFormErrors;
  showPassword: boolean;
  copiedPass: boolean;
  onToggleShowPassword: () => void;
  onGeneratePassword: () => void;
  onCopyPassword: () => void;
  onFieldChange: <K extends keyof AkunFormState>(
    key: K,
    val: AkunFormState[K],
  ) => void;
  onFieldBlur: (field: AkunFieldKey) => void;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-xs text-destructive">
      {message}
    </p>
  );
}

/** Langkah 1: Kredensial login (Email, Username, Password + generator). */
export function StepKredensial({
  akun,
  isEditing,
  state,
  errors,
  showPassword,
  copiedPass,
  onToggleShowPassword,
  onGeneratePassword,
  onCopyPassword,
  onFieldChange,
  onFieldBlur,
}: StepKredensialProps) {
  return (
    <div className="space-y-5">
      {isEditing && akun?.anggota && (
        <div className="flex items-start gap-2.5 rounded-xl bg-dashboard-surface/80 px-3.5 py-3 text-[13px] text-muted-foreground dark:bg-muted/40">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            Terhubung ke data Anggota:{" "}
            <strong className="font-semibold text-foreground">
              {akun.anggota.namaLengkap}
            </strong>
            {akun.anggota.noKta ? ` (No. KTA: ${akun.anggota.noKta})` : ""}.
          </span>
        </div>
      )}

      <div className="space-y-2">
        <Label
          htmlFor="akun-email"
          className="text-[13px] font-medium text-foreground"
        >
          Email <span className="text-destructive">*</span>
        </Label>
        <Input
          id="akun-email"
          name="email"
          type="email"
          autoComplete="email"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="admin.jambi@piki.or.id"
          value={state.email}
          onChange={(e) => onFieldChange("email", e.target.value)}
          onBlur={() => onFieldBlur("email")}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "akun-email-error" : undefined}
          className={dashboardInputClass}
        />
        <FieldError id="akun-email-error" message={errors.email} />
      </div>

      <div className="space-y-2">
        <Label
          htmlFor="akun-username"
          className="text-[13px] font-medium text-foreground"
        >
          Username <span className="text-destructive">*</span>
        </Label>
        <Input
          id="akun-username"
          name="username"
          autoComplete="username"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="admin_dpd_jambi"
          value={state.username}
          onChange={(e) => onFieldChange("username", e.target.value)}
          onBlur={() => onFieldBlur("username")}
          aria-invalid={Boolean(errors.username)}
          aria-describedby={
            errors.username
              ? "akun-username-hint akun-username-error"
              : "akun-username-hint"
          }
          className={dashboardInputClass}
        />
        <p id="akun-username-hint" className="text-xs text-muted-foreground">
          Minimal 3 karakter tanpa spasi, contoh: admin_dpd_jambi.
        </p>
        <FieldError id="akun-username-error" message={errors.username} />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label
            htmlFor="akun-password"
            className="text-[13px] font-medium text-foreground"
          >
            {isEditing ? "Reset Password (Opsional)" : "Password Awal"}{" "}
            {!isEditing && <span className="text-destructive">*</span>}
          </Label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onGeneratePassword}
            className="h-8 cursor-pointer gap-1.5 rounded-full px-3 text-xs font-medium text-primary hover:bg-primary/10 hover:text-primary"
          >
            <Wand2 className="size-3.5" aria-hidden="true" />
            <span>Generate Password</span>
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Input
              id="akun-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder={
                isEditing
                  ? "Kosongkan jika tidak ingin mengubah password"
                  : "Minimal 8 karakter"
              }
              value={state.password}
              onChange={(e) => onFieldChange("password", e.target.value)}
              onBlur={() => onFieldBlur("password")}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? "akun-password-error" : undefined
              }
              className={cn(dashboardInputClass, "pr-10 font-mono")}
            />
            <button
              type="button"
              aria-pressed={showPassword}
              aria-label={
                showPassword ? "Sembunyikan password" : "Tampilkan password"
              }
              onClick={onToggleShowPassword}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-0.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {state.password && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onCopyPassword}
              aria-label="Salin password"
              title="Salin password"
              className="size-10 shrink-0 cursor-pointer rounded-xl bg-dashboard-surface text-muted-foreground hover:bg-muted hover:text-foreground dark:bg-muted/50"
            >
              {copiedPass ? (
                <Check className="size-4 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="size-4" aria-hidden="true" />
              )}
            </Button>
          )}
        </div>

        <FieldError id="akun-password-error" message={errors.password} />
      </div>
    </div>
  );
}
