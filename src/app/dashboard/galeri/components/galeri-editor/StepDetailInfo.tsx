"use client";

import React, { useState } from "react";
import { Calendar, Check, ChevronsUpDown, MapPin, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import {
  dashboardInputClass,
  dashboardSelectTriggerClass,
} from "@/components/dashboard/ui/dashboard-primitives";
import {
  KATEGORI_GALERI_OPTIONS,
  formatTanggalIndo,
} from "@/features/galeri/types";
import { cn } from "@/lib/utils";
import type { GaleriFormErrors, GaleriFormState } from "./types";

interface StepDetailInfoProps {
  state: GaleriFormState;
  errors: GaleriFormErrors;
  parsedDate: Date | undefined;
  onFieldChange: <K extends keyof GaleriFormState>(
    key: K,
    val: GaleriFormState[K],
  ) => void;
}

const textareaClass =
  "min-h-24 rounded-xl border-transparent bg-dashboard-surface dark:border-transparent dark:bg-dashboard-surface px-3.5 py-2.5 text-[13.5px] leading-relaxed placeholder:text-muted-foreground/75 focus-visible:border-primary/40 focus-visible:bg-card dark:focus-visible:bg-card focus-visible:ring-0";

/** Langkah 2: Judul, Kategori Kegiatan, Tanggal Pelaksanaan, Lokasi, & Deskripsi. */
export function StepDetailInfo({
  state,
  errors,
  parsedDate,
  onFieldChange,
}: StepDetailInfoProps) {
  const [openCategoryPopover, setOpenCategoryPopover] = useState(false);
  const [openDatePicker, setOpenDatePicker] = useState(false);

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="media-title" className="text-[13px] font-medium">
          Judul Dokumentasi / Acara <span className="text-destructive">*</span>
        </Label>
        <Input
          id="media-title"
          name="title"
          placeholder="Contoh: Kongres Nasional DPP PIKI 2024"
          value={state.title}
          onChange={(e) => onFieldChange("title", e.target.value)}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? "media-title-error" : undefined}
          className={dashboardInputClass}
        />
        {errors.title && (
          <p
            id="media-title-error"
            role="alert"
            className="text-xs text-destructive"
          >
            {errors.title}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-[13px] font-medium">
            Kategori Kegiatan <span className="text-destructive">*</span>
          </Label>
          <Popover
            open={openCategoryPopover}
            onOpenChange={setOpenCategoryPopover}
          >
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  role="combobox"
                  aria-expanded={openCategoryPopover}
                  className={cn(
                    dashboardSelectTriggerClass,
                    "w-full cursor-pointer justify-between font-normal",
                  )}
                >
                  <span className="truncate">
                    {state.isCustomCategory
                      ? state.customKategori
                        ? `Lainnya: ${state.customKategori}`
                        : "Lainnya (Kategori Kustom)"
                      : state.kategori}
                  </span>
                  <ChevronsUpDown
                    className="ml-2 size-4 shrink-0 opacity-50"
                    aria-hidden="true"
                  />
                </Button>
              }
            />
            <PopoverContent className="w-72 rounded-xl p-0" align="start">
              <Command>
                <CommandInput placeholder="Cari kategori kegiatan..." />
                <CommandList>
                  <CommandEmpty>Kategori tidak ditemukan.</CommandEmpty>
                  <CommandGroup>
                    {KATEGORI_GALERI_OPTIONS.map((opt) => (
                      <CommandItem
                        key={opt}
                        value={opt}
                        onSelect={() => {
                          onFieldChange("kategori", opt);
                          onFieldChange("isCustomCategory", false);
                          setOpenCategoryPopover(false);
                        }}
                        className="flex cursor-pointer items-center justify-between"
                      >
                        <span>{opt}</span>
                        <Check
                          className={cn(
                            "size-4 text-primary",
                            !state.isCustomCategory && state.kategori === opt
                              ? "opacity-100"
                              : "opacity-0",
                          )}
                        />
                      </CommandItem>
                    ))}
                    <CommandItem
                      value="Lainnya"
                      onSelect={() => {
                        onFieldChange("kategori", "Lainnya");
                        onFieldChange("isCustomCategory", true);
                        setOpenCategoryPopover(false);
                      }}
                      className="flex cursor-pointer items-center justify-between border-t border-border/60 font-medium text-primary"
                    >
                      <span className="flex items-center gap-2">
                        <Plus className="size-3.5" aria-hidden="true" />
                        <span>Lainnya (Ketik Baru)...</span>
                      </span>
                      <Check
                        className={cn(
                          "size-4 text-primary",
                          state.isCustomCategory ? "opacity-100" : "opacity-0",
                        )}
                      />
                    </CommandItem>
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>

          {state.isCustomCategory && (
            <div className="space-y-1 pt-1">
              <Input
                id="media-custom-kategori"
                placeholder="Ketikkan nama kategori baru..."
                value={state.customKategori}
                onChange={(e) => onFieldChange("customKategori", e.target.value)}
                maxLength={100}
                aria-invalid={Boolean(errors.customKategori)}
                className={dashboardInputClass}
              />
              {errors.customKategori && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.customKategori}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="media-tanggal" className="text-[13px] font-medium">
            Tanggal Pelaksanaan <span className="text-destructive">*</span>
          </Label>
          <Popover
            open={openDatePicker}
            onOpenChange={setOpenDatePicker}
            modal={false}
          >
            <PopoverTrigger
              render={
                <Button
                  id="media-tanggal"
                  type="button"
                  variant="ghost"
                  className={cn(
                    dashboardSelectTriggerClass,
                    "w-full cursor-pointer justify-between text-left font-normal",
                    !state.tanggal && "text-muted-foreground",
                  )}
                >
                  <span>
                    {state.tanggal
                      ? formatTanggalIndo(state.tanggal, { month: "long" })
                      : "Pilih tanggal pelaksanaan"}
                  </span>
                  <Calendar
                    className="ml-2 size-4 shrink-0 opacity-50"
                    aria-hidden="true"
                  />
                </Button>
              }
            />
            <PopoverContent className="w-auto rounded-xl p-0" align="start">
              <CalendarPicker
                mode="single"
                selected={parsedDate}
                onSelect={(date) => {
                  if (date) {
                    const y = date.getFullYear();
                    const m = String(date.getMonth() + 1).padStart(2, "0");
                    const d = String(date.getDate()).padStart(2, "0");
                    onFieldChange("tanggal", `${y}-${m}-${d}`);
                  }
                  setOpenDatePicker(false);
                }}
                captionLayout="dropdown-years"
                defaultMonth={parsedDate || new Date()}
                startMonth={new Date(2010, 0)}
                endMonth={new Date(2035, 11)}
              />
            </PopoverContent>
          </Popover>
          {errors.tanggal && (
            <p role="alert" className="text-xs text-destructive">
              {errors.tanggal}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="media-location" className="text-[13px] font-medium">
          Lokasi Pelaksanaan{" "}
          <span className="text-xs font-normal text-muted-foreground">
            (Opsional)
          </span>
        </Label>
        <div className="relative">
          <Input
            id="media-location"
            placeholder="Contoh: Grand Sahid Jaya, Jakarta Pusat"
            value={state.lokasi}
            onChange={(e) => onFieldChange("lokasi", e.target.value)}
            className={cn(dashboardInputClass, "pr-9")}
          />
          <MapPin
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="media-desc" className="text-[13px] font-medium">
          Deskripsi Dokumentasi{" "}
          <span className="text-xs font-normal text-muted-foreground">
            (Opsional)
          </span>
        </Label>
        <Textarea
          id="media-desc"
          placeholder="Rangkum momen penting, delegasi yang hadir, dan hasil kegiatan..."
          rows={3}
          value={state.deskripsi}
          onChange={(e) => onFieldChange("deskripsi", e.target.value)}
          className={textareaClass}
        />
      </div>
    </div>
  );
}
