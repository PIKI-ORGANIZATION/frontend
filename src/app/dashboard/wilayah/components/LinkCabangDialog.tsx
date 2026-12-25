"use client";

import React, { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Loader2 } from "lucide-react";
import { CabangItem } from "@/features/wilayah/types";

interface LinkCabangDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetType: "DPD" | "DPC";
  targetId: string | number;
  targetName: string;
  currentCabangUuid?: string | null;
  cabangList: CabangItem[];
  onSave: (cabangUuid: string | null) => Promise<unknown>;
  isSubmitting: boolean;
}

interface LinkCabangFormInnerProps {
  targetType: "DPD" | "DPC";
  targetName: string;
  currentCabangUuid?: string | null;
  cabangList: CabangItem[];
  onSave: (cabangUuid: string | null) => Promise<unknown>;
  onCancel: () => void;
  isSubmitting: boolean;
}

function LinkCabangFormInner({
  targetType,
  targetName,
  currentCabangUuid,
  cabangList,
  onSave,
  onCancel,
  isSubmitting,
}: LinkCabangFormInnerProps) {
  const [selectedCabangUuid, setSelectedCabangUuid] = useState<string>(
    currentCabangUuid || "NONE",
  );

  const safeCabangList = Array.isArray(cabangList) ? cabangList : [];
  const availableCabang = safeCabangList.filter((c) => {
    if (c.uuid === currentCabangUuid) return true;
    if (targetType === "DPD") {
      return !c.dpdId && !c.dpcId;
    }
    return !c.dpcId && !c.dpdId;
  });

  const cabangOptions = useMemo(() => {
    return [
      {
        value: "NONE",
        label: "Tidak Ada Tautan (Lepas Tautan)",
        subLabel: "Kosongkan tautan",
      },
      ...availableCabang.map((c) => ({
        value: c.uuid,
        label: c.namaCabang,
        subLabel: `${c.kabupatenKota}, ${c.provinsi}`,
        searchKey: `${c.namaCabang} ${c.kabupatenKota} ${c.provinsi}`,
      })),
    ];
  }, [availableCabang]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalCabangUuid =
      selectedCabangUuid === "NONE" ? null : selectedCabangUuid;
    await onSave(finalCabangUuid);
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4 pt-2">
      <div className="space-y-2">
        <Label
          htmlFor="cabang-select"
          className="text-[13px] font-medium text-foreground"
        >
          Pilih Profil Cabang untuk {targetName}
        </Label>
        <SearchableSelect
          id="cabang-select"
          value={selectedCabangUuid}
          onValueChange={(val) => setSelectedCabangUuid(val)}
          options={cabangOptions}
          placeholder="Pilih cabang..."
          searchPlaceholder="Cari nama cabang atau kota..."
          emptyMessage="Tidak ada cabang yang tersedia"
          triggerClassName="h-10 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface px-3.5 text-[13.5px]"
        />
        <p className="text-xs text-muted-foreground">
          Hanya profil cabang publik yang belum terikat ke wilayah lain yang
          dapat dipilih.
        </p>
      </div>

      <DialogFooter className="gap-2 pt-3 sm:gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={onCancel}
          disabled={isSubmitting}
          className="h-10 rounded-full bg-dashboard-surface px-4 text-[13.5px] font-medium text-foreground hover:bg-muted dark:bg-muted/70 cursor-pointer"
        >
          Batal
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className="h-10 gap-1.5 rounded-full bg-primary px-5 text-[13.5px] font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
        >
          {isSubmitting && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>Simpan Tautan</span>
        </Button>
      </DialogFooter>
    </form>
  );
}

export function LinkCabangDialog({
  open,
  onOpenChange,
  targetType,
  targetName,
  currentCabangUuid,
  cabangList,
  onSave,
  isSubmitting,
}: LinkCabangDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl p-6">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            Tautkan Profil Cabang ke {targetType}
          </DialogTitle>
          <DialogDescription className="text-[13px] text-muted-foreground">
            Pilih profil cabang website resmi yang mewakili kepengurusan{" "}
            {targetName}.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <LinkCabangFormInner
            key={currentCabangUuid || "new-link"}
            targetType={targetType}
            targetName={targetName}
            currentCabangUuid={currentCabangUuid}
            cabangList={cabangList}
            onSave={onSave}
            onCancel={() => onOpenChange(false)}
            isSubmitting={isSubmitting}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
