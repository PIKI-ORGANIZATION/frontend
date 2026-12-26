"use client";

import React, { useState } from "react";
import { ArrowUpRight, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  DashboardSurfaceCard,
  dashboardGhostButtonClass,
  dashboardInputClass,
  dashboardPrimaryButtonClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import { HeroContent } from "../types";

interface HeroSectionTabProps {
  hero: HeroContent;
  onSave: (updated: HeroContent) => Promise<void>;
  isSaving?: boolean;
}

const TEXTAREA_CLASS =
  "rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface px-3.5 py-2.5 text-[13.5px] leading-relaxed focus-visible:border-primary/40 focus-visible:bg-card dark:focus-visible:bg-card focus-visible:ring-0";

export function HeroSectionTab({
  hero,
  onSave,
  isSaving = false,
}: HeroSectionTabProps) {
  const [localDraft, setLocalDraft] = useState<HeroContent | null>(null);
  const isDirty = localDraft !== null;
  const draft = localDraft ?? hero;

  const handleChange = <K extends keyof HeroContent>(
    key: K,
    value: HeroContent[K],
  ) => {
    setLocalDraft((prev) => ({ ...(prev ?? hero), [key]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim() || !draft.highlight.trim()) {
      toast.error("Judul utama dan sorotan tidak boleh kosong.");
      return;
    }

    const updated = {
      ...draft,
      updatedAt: new Date().toISOString(),
    };
    await onSave(updated);
    setLocalDraft(null);
    toast.success("Pengaturan Hero Section berhasil disimpan.");
  };

  const handleReset = () => {
    setLocalDraft(null);
    toast.info("Perubahan draf dibatalkan.");
  };

  return (
    <form noValidate onSubmit={handleSave} className="space-y-6">
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Kolom Kiri: Form Pengaturan Hero (7 col) */}
        <div className="space-y-5 lg:col-span-7">
          <DashboardSurfaceCard
            title="Teks Utama & Heading Hero"
            description="Konfigurasikan judul besar dan pengantar yang pertama kali dilihat pengunjung."
          >
            <div className="space-y-4">
              <div className="space-y-2">
                <Label
                  htmlFor="hero-eyebrow"
                  className="text-[13px] font-medium text-foreground"
                >
                  Label Atas (Eyebrow)
                </Label>
                <Input
                  id="hero-eyebrow"
                  value={draft.eyebrow}
                  onChange={(e) => handleChange("eyebrow", e.target.value)}
                  placeholder="Contoh: Persatuan Intelegensia Kristen Indonesia"
                  className={dashboardInputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label
                    htmlFor="hero-title"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Judul Baris Pertama{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="hero-title"
                    value={draft.title}
                    onChange={(e) => handleChange("title", e.target.value)}
                    placeholder="Contoh: Sistem Informasi"
                    className={dashboardInputClass}
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="hero-highlight"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Aksen Sorotan{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="hero-highlight"
                    value={draft.highlight}
                    onChange={(e) => handleChange("highlight", e.target.value)}
                    placeholder="Contoh: KTA Digital"
                    className={dashboardInputClass}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="hero-sub"
                  className="text-[13px] font-medium text-foreground"
                >
                  Deskripsi / Sub-headline
                </Label>
                <Textarea
                  id="hero-sub"
                  rows={3}
                  value={draft.subtitle}
                  onChange={(e) => handleChange("subtitle", e.target.value)}
                  placeholder="Deskripsi singkat layanan ekosistem keanggotaan terpadu..."
                  className={TEXTAREA_CLASS}
                />
              </div>
            </div>
          </DashboardSurfaceCard>

          <DashboardSurfaceCard
            title="Tombol Aksi (CTA)"
            description="Tautan tombol navigasi utama bagi calon anggota baru dan anggota terdaftar."
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label
                    htmlFor="cta1-text"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Label Tombol Utama
                  </Label>
                  <Input
                    id="cta1-text"
                    value={draft.primaryCtaText}
                    onChange={(e) =>
                      handleChange("primaryCtaText", e.target.value)
                    }
                    placeholder="Daftar Anggota"
                    className={dashboardInputClass}
                  />
                </div>
                <div className="space-y-2">
                  <Label
                    htmlFor="cta1-url"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Target Link Utama
                  </Label>
                  <Input
                    id="cta1-url"
                    value={draft.primaryCtaUrl}
                    onChange={(e) =>
                      handleChange("primaryCtaUrl", e.target.value)
                    }
                    placeholder="/register"
                    className={dashboardInputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label
                    htmlFor="cta2-text"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Label Tombol Sekunder
                  </Label>
                  <Input
                    id="cta2-text"
                    value={draft.secondaryCtaText}
                    onChange={(e) =>
                      handleChange("secondaryCtaText", e.target.value)
                    }
                    placeholder="Masuk Portal"
                    className={dashboardInputClass}
                  />
                </div>
                <div className="space-y-2">
                  <Label
                    htmlFor="cta2-url"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Target Link Sekunder
                  </Label>
                  <Input
                    id="cta2-url"
                    value={draft.secondaryCtaUrl}
                    onChange={(e) =>
                      handleChange("secondaryCtaUrl", e.target.value)
                    }
                    placeholder="/login"
                    className={dashboardInputClass}
                  />
                </div>
              </div>
            </div>
          </DashboardSurfaceCard>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[13px] text-muted-foreground">
              {isDirty ? (
                <span className="font-medium text-amber-600 dark:text-amber-400">
                  Ada perubahan yang belum disimpan
                </span>
              ) : (
                "Semua perubahan tersimpan"
              )}
            </span>

            <div className="flex items-center gap-2">
              {isDirty && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleReset}
                  disabled={isSaving}
                  className={`${dashboardGhostButtonClass} gap-1.5`}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Batal</span>
                </Button>
              )}
              <Button
                type="submit"
                disabled={isSaving}
                aria-busy={isSaving}
                className={dashboardPrimaryButtonClass}
              >
                {isSaving && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>
                  {isSaving ? "Menyimpan..." : "Simpan Pengaturan Hero"}
                </span>
              </Button>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Pratinjau Tampilan Hero (5 col) */}
        <div className="lg:sticky lg:top-6 lg:col-span-5">
          <DashboardSurfaceCard
            title="Simulasi Tampilan Hero Publik"
            description="Pratinjau langsung teks dan tombol pada beranda."
            footer={
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-mono">
                  Rute utama: {draft.primaryCtaUrl || "/register"}
                </span>
                <span>{isDirty ? "Draf lokal" : "Tersimpan"}</span>
              </div>
            }
          >
            <div className="rounded-xl bg-dashboard-surface p-5 text-center space-y-4">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {draft.eyebrow || "Persatuan Intelegensia Kristen Indonesia"}
              </p>

              <h3 className="text-2xl font-bold leading-[1.1] tracking-tight text-foreground sm:text-3xl">
                {draft.title || "Sistem Informasi"}{" "}
                <span className="text-primary">
                  {draft.highlight || "KTA Digital"}
                </span>
              </h3>

              <p className="mx-auto max-w-md line-clamp-3 text-[13px] leading-relaxed text-muted-foreground">
                {draft.subtitle || "Platform keanggotaan terpadu organisasi."}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-5 pt-1">
                <span className="inline-flex h-9 items-center rounded-[8px] bg-foreground px-4 text-xs font-medium text-background">
                  {draft.primaryCtaText || "Daftar Anggota"}
                </span>
                <span className="inline-flex items-center gap-1 border-b border-foreground/45 pb-0.5 text-xs font-medium text-foreground">
                  <span>{draft.secondaryCtaText || "Masuk Portal"}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </div>
          </DashboardSurfaceCard>
        </div>
      </div>
    </form>
  );
}
