"use client";

import React, { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormStepper } from "@/components/ui/form-stepper";
import {
  DashboardDetailSheet,
  drawerGhostButtonClass,
  drawerPrimaryButtonClass,
  useSheetSession,
} from "@/components/dashboard/ui/dashboard-sheet";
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

function GaleriWizardSheet({
  open,
  onOpenChange,
  editingItem,
  canSelectCabang,
  cabangOptions,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem: GaleriItem | null;
  canSelectCabang: boolean;
  cabangOptions: { uuid: string; namaCabang: string }[];
  onSave: (values: GaleriFormValues) => void;
}) {
  const form = useGaleriForm({
    editingItem,
    canSelectCabang,
    onSave: (values) => {
      onSave(values);
      onOpenChange(false);
    },
  });

  const stepContextRef = useRef<HTMLParagraphElement | null>(null);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    stepContextRef.current?.focus();
  }, [form.currentStep]);

  const activeStepMeta = GALERI_WIZARD_STEPS[form.currentStep];
  const isLastStep = form.currentStep === GALERI_WIZARD_STEPS.length - 1;

  const footerContent = (
    <div className="flex items-center justify-between gap-3">
      <div>
        {form.currentStep === 0 ? (
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={form.isUploading}
            className={drawerGhostButtonClass}
          >
            Batal
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            onClick={form.handlePrevStep}
            disabled={form.isUploading}
            className={drawerGhostButtonClass}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Kembali</span>
          </Button>
        )}
      </div>

      <div className="flex items-center gap-3">
        <span className="hidden font-mono text-xs tabular-nums text-foreground/60 sm:inline">
          Langkah {form.currentStep + 1} / {GALERI_WIZARD_STEPS.length}
        </span>

        {!isLastStep ? (
          <Button
            type="button"
            onClick={form.handleNextStep}
            disabled={form.isUploading}
            className={drawerPrimaryButtonClass}
          >
            <span>Lanjut</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        ) : (
          <Button
            type="submit"
            form={FORM_ID}
            disabled={form.isUploading}
            aria-busy={form.isUploading}
            className={drawerPrimaryButtonClass}
          >
            {form.isUploading && (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {form.isUploading
                ? "Menyimpan..."
                : editingItem
                  ? "Simpan Perubahan"
                  : "Simpan Dokumentasi"}
            </span>
          </Button>
        )}
      </div>
    </div>
  );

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
          : "Tambahkan foto, tautan YouTube, atau unggahan Instagram ke galeri PIKI."
      }
      headerExtra={
        <FormStepper
          steps={GALERI_WIZARD_STEPS}
          currentStep={form.currentStep}
          completedSteps={form.completedSteps}
          errorSteps={form.errorSteps}
          onStepClick={form.handleStepClick}
          canClickStep={form.canJumpToStep}
          ariaLabel="Tahapan dokumentasi galeri"
        />
      }
      footer={footerContent}
    >
      <form
        id={FORM_ID}
        onSubmit={form.handleSubmit}
        noValidate
        className="space-y-5"
      >
        {activeStepMeta.description ? (
          <p
            ref={stepContextRef}
            tabIndex={-1}
            className="text-[13px] leading-relaxed text-foreground/70 outline-none"
          >
            {activeStepMeta.description}
          </p>
        ) : null}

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
      </form>
    </DashboardDetailSheet>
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
    <GaleriWizardSheet
      key={`${sessionKey}-${editingItem?.id || "create-new"}`}
      open={open}
      onOpenChange={onOpenChange}
      editingItem={editingItem}
      canSelectCabang={canSelectCabang}
      cabangOptions={cabangOptions}
      onSave={onSave}
    />
  );
}
