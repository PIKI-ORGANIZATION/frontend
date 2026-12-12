"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CabangFieldKey, CabangFormErrors, CabangFormState } from "./types";

interface StepProfilVisiMisiProps {
  state: CabangFormState;
  errors: CabangFormErrors;
  onFieldChange: <K extends keyof CabangFormState>(
    key: K,
    val: CabangFormState[K],
  ) => void;
  onFieldBlur: (field: CabangFieldKey) => void;
  onAddMisi: () => void;
  onChangeMisi: (index: number, value: string) => void;
  onRemoveMisi: (index: number) => void;
}

/** Langkah 3: Deskripsi singkat, visi pelayanan, dan daftar poin misi cabang. */
export function StepProfilVisiMisi({
  state,
  errors,
  onFieldChange,
  onFieldBlur,
  onAddMisi,
  onChangeMisi,
  onRemoveMisi,
}: StepProfilVisiMisiProps) {
  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <Label
          htmlFor="cabang-deskripsi"
          className="text-sm font-medium text-foreground"
        >
          Deskripsi Singkat Cabang <span className="text-destructive">*</span>
        </Label>
        <Textarea
          id="cabang-deskripsi"
          name="deskripsiCabang"
          placeholder="Jelaskan profil singkat dan peran strategis cabang PIKI di wilayah ini..."
          value={state.deskripsiCabang}
          onChange={(e) => onFieldChange("deskripsiCabang", e.target.value)}
          onBlur={() => onFieldBlur("deskripsiCabang")}
          aria-invalid={Boolean(errors.deskripsiCabang)}
          aria-describedby={
            errors.deskripsiCabang ? "cabang-deskripsi-error" : undefined
          }
          required
          className="min-h-[88px] text-sm leading-relaxed resize-y"
        />
        {errors.deskripsiCabang && (
          <p
            id="cabang-deskripsi-error"
            role="alert"
            className="text-xs text-destructive"
          >
            {errors.deskripsiCabang}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label
          htmlFor="cabang-visi"
          className="text-sm font-medium text-foreground"
        >
          Visi Cabang <span className="text-destructive">*</span>
        </Label>
        <Textarea
          id="cabang-visi"
          name="visi"
          placeholder="Tuliskan visi pelayanan dan kontribusi cendekiawan Kristen di wilayah ini..."
          value={state.visi}
          onChange={(e) => onFieldChange("visi", e.target.value)}
          onBlur={() => onFieldBlur("visi")}
          aria-invalid={Boolean(errors.visi)}
          aria-describedby={errors.visi ? "cabang-visi-error" : undefined}
          required
          className="min-h-[80px] text-sm leading-relaxed resize-y"
        />
        {errors.visi && (
          <p
            id="cabang-visi-error"
            role="alert"
            className="text-xs text-destructive"
          >
            {errors.visi}
          </p>
        )}
      </div>

      <fieldset className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <legend className="text-sm font-medium text-foreground">
            Poin Misi Cabang <span className="text-destructive">*</span>
          </legend>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAddMisi}
            className="h-8 cursor-pointer gap-1.5 px-3 text-xs"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>Tambah Poin</span>
          </Button>
        </div>

        <div className="space-y-2">
          {state.misiList.map((misiItem, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="w-5 shrink-0 text-right font-mono text-xs tabular-nums text-muted-foreground">
                {idx + 1}.
              </span>
              <Input
                id={`cabang-misi-${idx}`}
                name={`misi_${idx}`}
                aria-label={`Poin misi ke-${idx + 1}`}
                placeholder={`Tuliskan poin misi ke-${idx + 1}...`}
                value={misiItem}
                onChange={(e) => onChangeMisi(idx, e.target.value)}
                onBlur={() => onFieldBlur("misi")}
                aria-invalid={Boolean(errors.misi)}
                aria-describedby={errors.misi ? "cabang-misi-error" : undefined}
                className="h-10 flex-1 text-sm"
              />
              {state.misiList.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onRemoveMisi(idx)}
                  aria-label={`Hapus poin misi ke-${idx + 1}`}
                  className="size-8 shrink-0 cursor-pointer text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              )}
            </div>
          ))}
        </div>

        {errors.misi && (
          <p
            id="cabang-misi-error"
            role="alert"
            className="text-xs text-destructive"
          >
            {errors.misi}
          </p>
        )}
      </fieldset>
    </div>
  );
}
