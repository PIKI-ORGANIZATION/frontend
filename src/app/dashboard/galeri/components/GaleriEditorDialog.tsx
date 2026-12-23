"use client";

import React, { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormStepper } from "@/components/ui/form-stepper";
import {
  DashboardDetailSheet,
  useSheetSession,
} from "@/components/dashboard/ui/dashboard-sheet";
import {
  dashboardGhostButtonClass,
  dashboardPrimaryButtonClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import type { GaleriFormValues, GaleriItem } from "@/features/galeri/types";
import { GALERI_WIZARD_STEPS } from "./galeri-editor/types";
import { useGaleriForm } from "./galeri-editor/useGaleriForm";
import { StepTipeMedia } from "./galeri-editor/StepTipeMedia";
import { StepDetailInfo } from "./galeri-editor/StepDetailInfo";
import { StepPublikasiWilayah } from "./galeri-editor/StepPublikasiWilayah";

interface GaleriEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem: GaleriItem | null;
  canSelectCabang?: boolean;
  cabangOptions?: { uuid: string; namaCabang: string }[];
  onSave: (values: GaleriFormValues) => void;
}

const FORM_ID = "galeri-editor-wizard-form";

function GaleriWizardInner({
  editingItem,
  canSelectCabang,
  cabangOptions,
  onSave,
  onCancel,
}: {
  editingItem: GaleriItem | null;
  canSelectCabang: boolean;
  cabangOptions: { uuid: string; namaCabang: string }[];
  onSave: (values: GaleriFormValues) => void;
  onCancel: () => void;
}) {
  const form = useGaleriForm({
    editingItem,
    canSelectCabang,
    onSave,
  });

  const stepHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    stepHeadingRef.current?.focus();
  }, [form.currentStep]);

  const activeStepMeta = GALERI_WIZARD_STEPS[form.currentStep];
  const isLastStep = form.currentStep === GALERI_WIZARD_STEPS.length - 1;

  return (
    <form
      id={FORM_ID}
      onSubmit={form.handleSubmit}
      noValidate
      className="flex flex-col gap-6"
    >
      {/* Stepper */}
      <FormStepper
        steps={GALERI_WIZARD_STEPS}
        currentStep={form.currentStep}
        completedSteps={form.completedSteps}
        errorSteps={form.errorSteps}
        onStepClick={form.handleStepClick}
        canClickStep={form.canJumpToStep}
        ariaLabel="Tahapan dokumentasi galeri"
      />

      {/* Step Title */}
      <div className="space-y-0.5">
        <h3
          ref={stepHeadingRef}
          tabIndex={-1}
          className="text-[15px] font-semibold text-foreground outline-none"
        >
          {form.currentStep + 1}. {activeStepMeta.label}
        </h3>
        {activeStepMeta.description && (
          <p className="text-[13px] text-muted-foreground">
            {activeStepMeta.description}
          </p>
        )}
      </div>

      {/* Step Content */}
      <div>
        {form.currentStep === 0 && (
          <StepTipeMedia
            state={form.state}
            errors={form.errors}
            youtubeId={form.youtubeId}
            instagramInfo={form.instagramInfo}
            isUploading={form.isUploading}
            uploadMessage={form.uploadMessage}
            isPreviewing={form.isPreviewing}
            uploadedVideoInfo={form.uploadedVideoInfo}
            onTypeChange={form.handleTypeChange}
            onSumberVideoChange={form.handleSumberVideoChange}
            onFieldChange={form.updateField}
            onInstagramPaste={form.handleInstagramPaste}
            onPhotoFileChange={form.handlePhotoFileChange}
            onVideoFileChange={form.handleVideoFileChange}
            onThumbFileChange={form.handleThumbFileChange}
          />
        )}

        {form.currentStep === 1 && (
          <StepDetailInfo
            state={form.state}
            errors={form.errors}
            parsedDate={form.parsedDate}
            onFieldChange={form.updateField}
          />
        )}

        {form.currentStep === 2 && (
          <StepPublikasiWilayah
            state={form.state}
            canSelectCabang={canSelectCabang}
            cabangOptions={cabangOptions}
            onTogglePenempatan={form.togglePenempatan}
            onStatusChange={form.handleStatusChange}
            onFeaturedChange={(checked) => form.updateField("featured", checked)}
            onCabangChange={(uuid) => form.updateField("cabangUuid", uuid)}
          />
        )}
      </div>

      {/* Navigation Footer */}
      <div className="flex items-center justify-between gap-3 border-t border-border/50 pt-5">
        <div>
          {form.currentStep === 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onCancel}
              disabled={form.isUploading}
              className={dashboardGhostButtonClass}
            >
              Batal
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={form.handlePrevStep}
              disabled={form.isUploading}
              className={dashboardGhostButtonClass}
            >
              <ArrowLeft className="mr-1.5 size-4" aria-hidden="true" />
              <span>Kembali</span>
            </Button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden font-mono text-xs tabular-nums text-muted-foreground sm:inline">
            Langkah {form.currentStep + 1} / {GALERI_WIZARD_STEPS.length}
          </span>

          {!isLastStep ? (
            <Button
              type="button"
              size="sm"
              onClick={form.handleNextStep}
              disabled={form.isUploading}
              className={dashboardPrimaryButtonClass}
            >
              <span>Lanjut</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="submit"
              size="sm"
              disabled={form.isUploading}
              className={dashboardPrimaryButtonClass}
            >
              {form.isUploading && (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              )}
              <span>
                {form.isUploading
                  ? "Menyimpan..."
                  : editingItem
                    ? "Simpan Perubahan"
                    : "Tambah Media"}
              </span>
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}

export function GaleriEditorDialog({
  open,
  onOpenChange,
  editingItem,
  canSelectCabang = false,
  cabangOptions = [],
  onSave,
}: GaleriEditorDialogProps) {
  const sessionKey = useSheetSession(open);

  return (
    <DashboardDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={
        editingItem ? "Edit Dokumentasi Media" : "Tambah Dokumentasi Media"
      }
      description={
        editingItem
          ? "Perbarui media, keterangan acara, atau pengaturan publikasi galeri."
          : "Lengkapi 3 langkah singkat untuk menambahkan dokumentasi foto, video, atau Instagram PIKI."
      }
    >
      <GaleriWizardInner
        key={`${sessionKey}-${editingItem?.id || "create-new"}`}
        editingItem={editingItem}
        canSelectCabang={canSelectCabang}
        cabangOptions={cabangOptions}
        onSave={(values) => {
          onSave(values);
          onOpenChange(false);
        }}
        onCancel={() => onOpenChange(false)}
      />
    </DashboardDetailSheet>
  );
}
