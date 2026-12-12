"use client";

import React, { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, ImageIcon, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FormStepper } from "@/components/ui/form-stepper";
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

interface GaleriWizardInnerProps {
  editingItem: GaleriItem | null;
  canSelectCabang: boolean;
  cabangOptions: { uuid: string; namaCabang: string }[];
  onSave: (values: GaleriFormValues) => void;
  onCancel: () => void;
}

function GaleriWizardInner({
  editingItem,
  canSelectCabang,
  cabangOptions,
  onSave,
  onCancel,
}: GaleriWizardInnerProps) {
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
      onSubmit={form.handleSubmit}
      noValidate
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      {/* Sticky Stepper Bar */}
      <div className="shrink-0 border-b border-border/80 bg-muted/15 px-6 py-3.5">
        <FormStepper
          steps={GALERI_WIZARD_STEPS}
          currentStep={form.currentStep}
          completedSteps={form.completedSteps}
          errorSteps={form.errorSteps}
          onStepClick={form.handleStepClick}
          canClickStep={form.canJumpToStep}
          ariaLabel="Tahapan dokumentasi galeri"
        />
      </div>

      {/* Scrollable Step Content */}
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
        <div className="mb-4">
          <h3
            ref={stepHeadingRef}
            tabIndex={-1}
            className="text-sm font-semibold text-foreground outline-none sm:text-base"
          >
            {form.currentStep + 1}. {activeStepMeta.label}
          </h3>
          {activeStepMeta.description && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {activeStepMeta.description}
            </p>
          )}
        </div>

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

      {/* Sticky Footer */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border/80 bg-muted/15 px-6 py-3.5">
        <div>
          {form.currentStep === 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onCancel}
              disabled={form.isUploading}
              className="cursor-pointer"
            >
              Batal
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={form.handlePrevStep}
              disabled={form.isUploading}
              className="cursor-pointer gap-1.5"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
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
              className="cursor-pointer gap-1.5"
            >
              <span>Lanjut</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="submit"
              size="sm"
              disabled={form.isUploading}
              className="cursor-pointer gap-1.5"
            >
              {form.isUploading && (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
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
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="shrink-0 border-b border-border/80 px-6 py-4">
          <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground sm:text-lg">
            <ImageIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate">
              {editingItem
                ? "Edit Dokumentasi Media"
                : "Tambah Dokumentasi Media"}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground sm:text-sm">
            {editingItem
              ? "Perbarui media, keterangan acara, atau pengaturan publikasi galeri."
              : "Lengkapi 3 langkah singkat untuk menambahkan dokumentasi foto, video, atau Instagram PIKI."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <GaleriWizardInner
            key={editingItem?.id || "create-new"}
            editingItem={editingItem}
            canSelectCabang={canSelectCabang}
            cabangOptions={cabangOptions}
            onSave={(values) => {
              onSave(values);
              onOpenChange(false);
            }}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
