"use client";

import React, { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, Building2, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FormStepper } from "@/components/ui/form-stepper";
import {
  CabangFormValues,
  CabangItem,
  DpcItem,
  DpdItem,
  MasterProvinsi,
} from "@/features/wilayah/types";
import { CABANG_WIZARD_STEPS } from "./cabang-editor/types";
import { useCabangForm } from "./cabang-editor/useCabangForm";
import { StepWilayahIdentitas } from "./cabang-editor/StepWilayahIdentitas";
import { StepKontakSosmed } from "./cabang-editor/StepKontakSosmed";
import { StepProfilVisiMisi } from "./cabang-editor/StepProfilVisiMisi";

interface CabangEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cabang: CabangItem | null;
  cabangList: CabangItem[];
  dpdList: DpdItem[];
  dpcList: DpcItem[];
  masterProvinsi: MasterProvinsi[];
  isSuperAdmin?: boolean;
  onSave: (payload: CabangFormValues) => Promise<unknown>;
  isSubmitting: boolean;
}

interface CabangWizardInnerProps {
  cabang: CabangItem | null;
  cabangList: CabangItem[];
  dpdList: DpdItem[];
  dpcList: DpcItem[];
  masterProvinsi: MasterProvinsi[];
  isSuperAdmin: boolean;
  onSave: (payload: CabangFormValues) => Promise<unknown>;
  onCancel: () => void;
  isSubmitting: boolean;
}

function CabangWizardInner({
  cabang,
  cabangList,
  dpdList,
  dpcList,
  masterProvinsi,
  isSuperAdmin,
  onSave,
  onCancel,
  isSubmitting,
}: CabangWizardInnerProps) {
  const form = useCabangForm({
    cabang,
    cabangList,
    dpdList,
    dpcList,
    masterProvinsi,
    isSuperAdmin,
    onSave,
  });

  const stepHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const hasMountedRef = useRef(false);

  // Pindahkan fokus ke heading langkah baru saat berpindah step (Modern Web Guidance)
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    stepHeadingRef.current?.focus();
  }, [form.currentStep]);

  const activeStepMeta = CABANG_WIZARD_STEPS[form.currentStep];
  const isLastStep = form.currentStep === CABANG_WIZARD_STEPS.length - 1;

  return (
    <form
      onSubmit={form.handleSubmit}
      noValidate
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      {/* Sticky Stepper Bar */}
      <div className="shrink-0 border-b border-border/80 bg-muted/15 px-6 py-3.5">
        <FormStepper
          steps={CABANG_WIZARD_STEPS}
          currentStep={form.currentStep}
          completedSteps={form.completedSteps}
          errorSteps={form.errorSteps}
          onStepClick={form.handleStepClick}
          canClickStep={form.canJumpToStep}
          ariaLabel="Tahapan profil cabang"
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
          <StepWilayahIdentitas
            state={form.state}
            errors={form.errors}
            isSuperAdmin={isSuperAdmin}
            isEditing={form.isEditing}
            isLoadingKab={form.isLoadingKab}
            availableDpdOptions={form.availableDpdOptions}
            availableDpcOptions={form.availableDpcOptions}
            provinsiOptions={form.provinsiOptions}
            kabupatenOptions={form.kabupatenOptions}
            onLinkTypeChange={form.handleLinkTypeChange}
            onSelectTarget={form.handleSelectTarget}
            onProvinsiChange={form.handleProvinsiChange}
            onStatusChange={form.handleStatusChange}
            onFieldChange={form.updateField}
            onFieldBlur={form.handleFieldBlur}
          />
        )}

        {form.currentStep === 1 && (
          <StepKontakSosmed
            state={form.state}
            errors={form.errors}
            onFieldChange={form.updateField}
            onFieldBlur={form.handleFieldBlur}
          />
        )}

        {form.currentStep === 2 && (
          <StepProfilVisiMisi
            state={form.state}
            errors={form.errors}
            onFieldChange={form.updateField}
            onFieldBlur={form.handleFieldBlur}
            onAddMisi={form.handleAddMisi}
            onChangeMisi={form.handleChangeMisi}
            onRemoveMisi={form.handleRemoveMisi}
          />
        )}
      </div>

      {/* Sticky Footer Navigation */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border/80 bg-muted/15 px-6 py-3.5">
        <div>
          {form.currentStep === 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onCancel}
              disabled={isSubmitting}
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
              disabled={isSubmitting}
              className="cursor-pointer gap-1.5"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Kembali</span>
            </Button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden font-mono text-xs tabular-nums text-muted-foreground sm:inline">
            Langkah {form.currentStep + 1} / {CABANG_WIZARD_STEPS.length}
          </span>

          {!isLastStep ? (
            <Button
              type="button"
              size="sm"
              onClick={form.handleNextStep}
              disabled={isSubmitting}
              className="cursor-pointer gap-1.5"
            >
              <span>Lanjut</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="cursor-pointer gap-1.5"
            >
              {isSubmitting && (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>
                {form.isEditing ? "Simpan Perubahan" : "Simpan Profil Cabang"}
              </span>
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}

export function CabangEditorDialog({
  open,
  onOpenChange,
  cabang,
  cabangList,
  dpdList,
  dpcList,
  masterProvinsi,
  isSuperAdmin = true,
  onSave,
  isSubmitting,
}: CabangEditorDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="shrink-0 border-b border-border/80 px-6 py-4">
          <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground sm:text-lg">
            <Building2 className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate">
              {cabang
                ? `Edit Profil Cabang: ${cabang.namaCabang}`
                : "Tambah Profil Cabang Baru"}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground sm:text-sm">
            {cabang
              ? "Perbarui informasi profil publik, kontak, visi-misi, serta tautan wilayah cabang."
              : "Lengkapi 3 langkah singkat untuk membuat profil cabang resmi PIKI."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <CabangWizardInner
            key={cabang?.uuid || "new-cabang"}
            cabang={cabang}
            cabangList={cabangList}
            dpdList={dpdList}
            dpcList={dpcList}
            masterProvinsi={masterProvinsi}
            isSuperAdmin={isSuperAdmin}
            onSave={onSave}
            onCancel={() => onOpenChange(false)}
            isSubmitting={isSubmitting}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
