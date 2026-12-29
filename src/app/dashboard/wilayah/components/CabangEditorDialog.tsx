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

interface CabangWizardSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cabang: CabangItem | null;
  cabangList: CabangItem[];
  dpdList: DpdItem[];
  dpcList: DpcItem[];
  masterProvinsi: MasterProvinsi[];
  isSuperAdmin: boolean;
  onSave: (payload: CabangFormValues) => Promise<unknown>;
  isSubmitting: boolean;
}

const CABANG_FORM_ID = "cabang-wizard-form";

function CabangWizardSheet({
  open,
  onOpenChange,
  cabang,
  cabangList,
  dpdList,
  dpcList,
  masterProvinsi,
  isSuperAdmin,
  onSave,
  isSubmitting,
}: CabangWizardSheetProps) {
  const form = useCabangForm({
    cabang,
    cabangList,
    dpdList,
    dpcList,
    masterProvinsi,
    isSuperAdmin,
    onSave,
  });

  const stepContextRef = useRef<HTMLParagraphElement | null>(null);
  const hasMountedRef = useRef(false);

  // Pindahkan fokus ke konteks langkah baru saat berpindah step (Modern Web Guidance)
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    stepContextRef.current?.focus();
  }, [form.currentStep]);

  const activeStepMeta = CABANG_WIZARD_STEPS[form.currentStep];
  const isLastStep = form.currentStep === CABANG_WIZARD_STEPS.length - 1;

  const footerContent = (
    <div className="flex items-center justify-between gap-3">
      <div>
        {form.currentStep === 0 ? (
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className={drawerGhostButtonClass}
          >
            Batal
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            onClick={form.handlePrevStep}
            disabled={isSubmitting}
            className={drawerGhostButtonClass}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali</span>
          </Button>
        )}
      </div>

      <div className="flex items-center gap-3">
        <span className="hidden font-mono text-xs tabular-nums text-foreground/60 sm:inline">
          Langkah {form.currentStep + 1} / {CABANG_WIZARD_STEPS.length}
        </span>

        {!isLastStep ? (
          <Button
            type="button"
            onClick={form.handleNextStep}
            disabled={isSubmitting}
            className={drawerPrimaryButtonClass}
          >
            <span>Lanjut</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        ) : (
          <Button
            type="submit"
            form={CABANG_FORM_ID}
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className={drawerPrimaryButtonClass}
          >
            {isSubmitting && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {form.isEditing ? "Simpan Perubahan" : "Simpan Profil Wilayah"}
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
        cabang
          ? `Edit Profil Wilayah: ${cabang.namaCabang}`
          : "Tambah Profil Wilayah Baru"
      }
      description={
        cabang
          ? "Perbarui informasi profil publik, kontak, dan visi-misi wilayah."
          : "Kelola identitas wilayah, kontak resmi, serta visi dan misi publik PIKI."
      }
      headerExtra={
        <FormStepper
          steps={CABANG_WIZARD_STEPS}
          currentStep={form.currentStep}
          completedSteps={form.completedSteps}
          errorSteps={form.errorSteps}
          onStepClick={form.handleStepClick}
          canClickStep={form.canJumpToStep}
          ariaLabel="Tahapan profil cabang"
        />
      }
      footer={footerContent}
    >
      <form id={CABANG_FORM_ID} onSubmit={form.handleSubmit} noValidate>
        {activeStepMeta.description ? (
          <p
            ref={stepContextRef}
            tabIndex={-1}
            className="mb-5 text-[13px] leading-relaxed text-foreground/70 outline-none"
          >
            {activeStepMeta.description}
          </p>
        ) : null}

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
      </form>
    </DashboardDetailSheet>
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
  const session = useSheetSession(open);

  return (
    <CabangWizardSheet
      key={`${session}-${cabang?.uuid || "new-cabang"}`}
      open={open}
      onOpenChange={onOpenChange}
      cabang={cabang}
      cabangList={cabangList}
      dpdList={dpdList}
      dpcList={dpcList}
      masterProvinsi={masterProvinsi}
      isSuperAdmin={isSuperAdmin}
      onSave={onSave}
      isSubmitting={isSubmitting}
    />
  );
}
