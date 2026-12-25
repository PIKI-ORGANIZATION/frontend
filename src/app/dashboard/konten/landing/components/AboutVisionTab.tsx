"use client";

import React, { useState } from "react";
import { Plus, Trash2, RotateCcw, Loader2 } from "lucide-react";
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
import { AboutVisionContent } from "../types";

interface AboutVisionTabProps {
  data: AboutVisionContent;
  onSave: (updated: AboutVisionContent) => Promise<void>;
  isSaving?: boolean;
}

const TEXTAREA_CLASS =
  "rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface px-3.5 py-2.5 text-[13.5px] leading-relaxed focus-visible:border-primary/40 focus-visible:bg-card dark:focus-visible:bg-card focus-visible:ring-0";

export function AboutVisionTab({
  data,
  onSave,
  isSaving = false,
}: AboutVisionTabProps) {
  const [localDraft, setLocalDraft] = useState<AboutVisionContent | null>(null);
  const isDirty = localDraft !== null;
  const draft = localDraft ?? data;

  const handleChange = <K extends keyof AboutVisionContent>(
    key: K,
    value: AboutVisionContent[K],
  ) => {
    setLocalDraft((prev) => ({ ...(prev ?? data), [key]: value }));
  };

  const handleMissionChange = (index: number, text: string) => {
    setLocalDraft((prev) => {
      const base = prev ?? data;
      const nextMissions = [...base.missionPoints];
      nextMissions[index] = text;
      return { ...base, missionPoints: nextMissions };
    });
  };

  const handleAddMission = () => {
    setLocalDraft((prev) => {
      const base = prev ?? data;
      return {
        ...base,
        missionPoints: [...base.missionPoints, ""],
      };
    });
  };

  const handleRemoveMission = (index: number) => {
    if (draft.missionPoints.length <= 1) {
      toast.error("Minimal harus ada satu butir misi organisasi.");
      return;
    }
    setLocalDraft((prev) => {
      const base = prev ?? data;
      return {
        ...base,
        missionPoints: base.missionPoints.filter((_, i) => i !== index),
      };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!draft.aboutDescription.trim() || !draft.visionText.trim()) {
      toast.error("Deskripsi organisasi dan teks visi wajib diisi.");
      return;
    }

    const filteredMissions = draft.missionPoints
      .map((m) => m.trim())
      .filter(Boolean);

    if (filteredMissions.length === 0) {
      toast.error("Minimal harus ada satu butir misi yang terisi.");
      return;
    }

    const updated: AboutVisionContent = {
      ...draft,
      missionPoints: filteredMissions,
      updatedAt: new Date().toISOString(),
    };

    await onSave(updated);
    setLocalDraft(null);
    toast.success("Konten Profil, Visi, dan Misi berhasil disimpan.");
  };

  const handleReset = () => {
    setLocalDraft(null);
    toast.info("Perubahan draf dibatalkan.");
  };

  const validMissionPoints = draft.missionPoints.filter((m) => m.trim());

  return (
    <form noValidate onSubmit={handleSave} className="space-y-6">
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Kolom Kiri: Form Tentang, Visi & Misi (7 col) */}
        <div className="space-y-5 lg:col-span-7">
          {/* 1. Tentang Organisasi */}
          <DashboardSurfaceCard
            title="Tentang Organisasi"
            description="Teks pengantar profil organisasi yang tampil langsung di bawah hero section."
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label
                    htmlFor="about-tagline"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Label Kecil
                  </Label>
                  <Input
                    id="about-tagline"
                    value={draft.aboutTagline}
                    onChange={(e) =>
                      handleChange("aboutTagline", e.target.value)
                    }
                    placeholder="Tentang Organisasi"
                    className={dashboardInputClass}
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="about-title"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Judul Baris 1
                  </Label>
                  <Input
                    id="about-title"
                    value={draft.aboutTitle}
                    onChange={(e) => handleChange("aboutTitle", e.target.value)}
                    placeholder="Wadah Perhimpunan"
                    className={dashboardInputClass}
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="about-highlight"
                    className="text-[13px] font-medium text-foreground"
                  >
                    Aksen Judul (Biru)
                  </Label>
                  <Input
                    id="about-highlight"
                    value={draft.aboutHighlight}
                    onChange={(e) =>
                      handleChange("aboutHighlight", e.target.value)
                    }
                    placeholder="Intelektual Kristen"
                    className={dashboardInputClass}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="about-desc"
                  className="text-[13px] font-medium text-foreground"
                >
                  Narasi Profil Pengantar{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="about-desc"
                  rows={4}
                  value={draft.aboutDescription}
                  onChange={(e) =>
                    handleChange("aboutDescription", e.target.value)
                  }
                  placeholder="Persatuan Intelegensia Kristen Indonesia (PIKI) terpanggil..."
                  className={TEXTAREA_CLASS}
                />
              </div>
            </div>
          </DashboardSurfaceCard>

          {/* 2. Visi Organisasi */}
          <DashboardSurfaceCard
            title="Visi Organisasi"
            description="Arah pandang dan cita-cita luhur perhimpunan intelektual PIKI."
          >
            <div className="space-y-4">
              <div className="max-w-xs space-y-2">
                <Label
                  htmlFor="vision-title"
                  className="text-[13px] font-medium text-foreground"
                >
                  Judul Bagian Visi
                </Label>
                <Input
                  id="vision-title"
                  value={draft.visionTitle}
                  onChange={(e) => handleChange("visionTitle", e.target.value)}
                  placeholder="Visi PIKI"
                  className={dashboardInputClass}
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="vision-text"
                  className="text-[13px] font-medium text-foreground"
                >
                  Teks Pernyataan Visi{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="vision-text"
                  rows={3}
                  value={draft.visionText}
                  onChange={(e) => handleChange("visionText", e.target.value)}
                  placeholder="Mewujudkan komunitas intelektual Kristen yang kritis, kreatif, dan transformatif..."
                  className={TEXTAREA_CLASS}
                />
              </div>
            </div>
          </DashboardSurfaceCard>

          {/* 3. Butir-butir Misi */}
          <DashboardSurfaceCard
            title="Butir-butir Misi Organisasi"
            description="Daftar agenda strategis misi PIKI yang tampil terurut."
            action={
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleAddMission}
                className="h-9 gap-1.5 rounded-full bg-dashboard-surface px-3.5 text-xs font-medium text-foreground hover:bg-muted dark:bg-muted/70 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tambah Butir</span>
              </Button>
            }
          >
            <div className="space-y-3">
              {draft.missionPoints.map((point, index) => (
                <div key={index} className="flex items-start gap-3">
                  <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-dashboard-surface font-mono text-xs font-semibold tabular-nums text-muted-foreground dark:bg-muted">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="flex-1 min-w-0">
                    <Textarea
                      rows={2}
                      value={point}
                      onChange={(e) =>
                        handleMissionChange(index, e.target.value)
                      }
                      placeholder={`Uraian butir misi ${String(index + 1).padStart(2, "0")}...`}
                      className={TEXTAREA_CLASS}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => handleRemoveMission(index)}
                    aria-label={`Hapus butir misi ${index + 1}`}
                    title="Hapus butir misi ini"
                    disabled={draft.missionPoints.length <= 1}
                    className="mt-1 h-8 w-8 shrink-0 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              ))}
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
                  {isSaving ? "Menyimpan..." : "Simpan Profil & Visi Misi"}
                </span>
              </Button>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Live Preview Tentang & Visi-Misi (5 col) */}
        <div className="lg:sticky lg:top-6 lg:col-span-5">
          <DashboardSurfaceCard
            title="Simulasi Tampilan Tentang & Visi-Misi"
            description="Pratinjau langsung ringkasan profil, visi, dan misi."
          >
            <div className="space-y-5">
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-primary">
                  {draft.aboutTagline || "Tentang Organisasi"}
                </p>
                <h4 className="text-xl font-bold leading-tight tracking-tight text-foreground">
                  {draft.aboutTitle || "Wadah Perhimpunan"}{" "}
                  <span className="text-primary">
                    {draft.aboutHighlight || "Intelektual Kristen"}
                  </span>
                </h4>
                <p className="line-clamp-4 text-[13px] leading-relaxed text-muted-foreground">
                  {draft.aboutDescription}
                </p>
              </div>

              <div className="space-y-1.5 border-t border-border/50 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  {draft.visionTitle || "Visi PIKI"}
                </p>
                <p className="text-[13px] leading-relaxed text-muted-foreground">
                  {draft.visionText}
                </p>
              </div>

              <div className="space-y-2 border-t border-border/50 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  Butir Misi ({validMissionPoints.length})
                </p>
                <ul className="space-y-2">
                  {validMissionPoints.slice(0, 4).map((point, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-[13px] leading-relaxed text-muted-foreground"
                    >
                      <span className="font-mono text-xs font-semibold tabular-nums text-primary">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="line-clamp-2">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </DashboardSurfaceCard>
        </div>
      </div>
    </form>
  );
}
