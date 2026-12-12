"use client";

import React from "react";
import { Check, Copy, Eye, EyeOff, Info, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
    <div className="space-y-4">
      {isEditing && akun?.anggota && (
        <div className="flex items-start gap-2.5 rounded-lg border border-border/80 bg-muted/30 px-3.5 py-2.5 text-xs text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            Terhubung ke data Anggota:{" "}
            <strong className="text-foreground">
              {akun.anggota.namaLengkap}
            </strong>
            {akun.anggota.noKta ? ` (No. KTA: ${akun.anggota.noKta})` : ""}.
          </span>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="akun-email" className="text-sm font-medium text-foreground">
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
          required
          className="h-10 text-sm"
        />
        {errors.email && (
          <p id="akun-email-error" role="alert" className="text-xs text-destructive">
            {errors.email}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="akun-username" className="text-sm font-medium text-foreground">
          Username <span className="text-destructive">*</span>
        </Label>
        <p id="akun-username-hint" className="text-xs text-muted-foreground">
          Minimal 3 karakter tanpa spasi, contoh: admin_dpd_jambi.
        </p>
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
          required
          className="h-10 text-sm"
        />
        {errors.username && (
          <p id="akun-username-error" role="alert" className="text-xs text-destructive">
            {errors.username}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="akun-password" className="text-sm font-medium text-foreground">
            {isEditing ? "Reset Password (Opsional)" : "Password Awal"}{" "}
            {!isEditing && <span className="text-destructive">*</span>}
          </Label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onGeneratePassword}
            className="h-7 cursor-pointer gap-1.5 px-2.5 text-xs text-primary hover:text-primary"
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
              aria-describedby={errors.password ? "akun-password-error" : undefined}
              required={!isEditing}
              className="h-10 pr-10 font-mono text-sm"
            />
            <button
              type="button"
              aria-pressed={showPassword}
              aria-label={
                showPassword ? "Sembunyikan password" : "Tampilkan password"
              }
              onClick={onToggleShowPassword}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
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
              variant="outline"
              size="icon"
              onClick={onCopyPassword}
              aria-label="Salin password"
              title="Salin password"
              className="size-10 shrink-0 cursor-pointer"
            >
              {copiedPass ? (
                <Check className="size-4 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="size-4" aria-hidden="true" />
              )}
            </Button>
          )}
        </div>

        {errors.password && (
          <p id="akun-password-error" role="alert" className="text-xs text-destructive">
            {errors.password}
          </p>
        )}
      </div>
    </div>
  );
}
