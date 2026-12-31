"use client";

import * as React from "react";
import Image from "next/image";
import {
  AlertCircle,
  CheckCircle2,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export interface UploadedFile {
  id: string;
  file: File;
  progress: number;
  status: "ready" | "uploading" | "completed" | "error";
  previewUrl?: string | null;
}

export interface FileUploadCardProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange"> {
  files: UploadedFile[];
  onFilesChange: (files: File[]) => void;
  onFileRemove: (id: string) => void;
  onClose?: () => void;
  title?: string;
  subtitle?: string;
  dropLabel?: string;
  hint?: string;
  browseLabel?: string;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  inputId?: string;
  describedBy?: string;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 KB";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.min(
    Math.floor(Math.log(bytes) / Math.log(k)),
    sizes.length - 1,
  );
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

function getFileExtension(file: File): string {
  const fromName = file.name.split(".").pop()?.trim().toUpperCase();
  if (fromName && fromName.length <= 4) return fromName;
  const fromMime = file.type.split("/")[1]?.toUpperCase().slice(0, 4);
  return fromMime || "FILE";
}

export const FileUploadCard = React.forwardRef<
  HTMLDivElement,
  FileUploadCardProps
>(
  (
    {
      className,
      files = [],
      onFilesChange,
      onFileRemove,
      onClose,
      title = "Unggah Berkas",
      subtitle = "Pilih atau tarik berkas ke area di bawah ini.",
      dropLabel = "Pilih berkas atau tarik dan lepas di sini",
      hint = "Format JPG, PNG, WebP, atau PDF, maksimal 5 MB.",
      browseLabel = "Pilih Berkas",
      accept,
      multiple = false,
      disabled = false,
      invalid = false,
      inputId,
      describedBy,
      ...props
    },
    ref,
  ) => {
    const prefersReducedMotion = useReducedMotion();
    const [isDragging, setIsDragging] = React.useState(false);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (!disabled) setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      if (disabled) return;
      const droppedFiles = Array.from(e.dataTransfer.files);
      if (droppedFiles.length > 0) {
        onFilesChange(multiple ? droppedFiles : [droppedFiles[0]]);
      }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFiles = Array.from(e.target.files || []);
      if (selectedFiles.length > 0) {
        onFilesChange(multiple ? selectedFiles : [selectedFiles[0]]);
      }
      e.target.value = "";
    };

    const triggerFileSelect = () => {
      if (!disabled) {
        fileInputRef.current?.click();
      }
    };

    const handleDropzoneKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!disabled && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        triggerFileSelect();
      }
    };

    const itemVariants = prefersReducedMotion
      ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
      : { hidden: { opacity: 0, y: 6 }, visible: { opacity: 1, y: 0 } };

    return (
      <div
        ref={ref}
        tabIndex={-1}
        className={cn(
          "w-full rounded-lg border border-input bg-transparent outline-none transition-colors dark:bg-input/20",
          className,
        )}
        {...props}
      >
        <div className="p-4 sm:p-5">
          {/* Header ringkas */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-foreground/70"
              >
                <UploadCloud className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">{title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {subtitle}
                </p>
              </div>
            </div>
            {onClose ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Tutup panel unggah"
                className="size-8 shrink-0 cursor-pointer rounded-full"
                onClick={onClose}
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            ) : null}
          </div>

          {/* Dropzone */}
          <div
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-label={dropLabel}
            aria-disabled={disabled}
            aria-describedby={describedBy}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={triggerFileSelect}
            onKeyDown={handleDropzoneKeyDown}
            className={cn(
              "mt-4 flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-6 text-center transition-colors duration-150 outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 sm:px-6 sm:py-7",
              disabled
                ? "cursor-not-allowed opacity-60 border-input"
                : isDragging
                  ? "cursor-pointer border-primary bg-primary/[0.05] dark:border-blue-400 dark:bg-blue-500/10"
                  : invalid
                    ? "cursor-pointer border-destructive/70 bg-destructive/[0.02]"
                    : "cursor-pointer border-muted-foreground/30 hover:border-foreground/45 hover:bg-muted/20",
            )}
          >
            <input
              ref={fileInputRef}
              id={inputId}
              type="file"
              accept={accept}
              multiple={multiple}
              disabled={disabled}
              aria-invalid={invalid || undefined}
              className="hidden"
              onChange={handleFileSelect}
            />
            <UploadCloud
              className="mb-2.5 size-7 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-foreground">{dropLabel}</p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
              {hint}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              tabIndex={-1}
              className="pointer-events-none mt-4 h-9 rounded-lg px-4 text-xs font-medium"
            >
              {browseLabel}
            </Button>
          </div>
        </div>

        {/* Daftar berkas terpilih / terunggah */}
        {files.length > 0 ? (
          <div className="border-t border-border/60 px-4 py-3.5 sm:px-5 sm:py-4">
            <ul className="space-y-3">
              <AnimatePresence initial={false}>
                {files.map((item) => {
                  const ext = getFileExtension(item.file);
                  return (
                    <motion.li
                      key={item.id}
                      variants={itemVariants}
                      initial="hidden"
                      animate="visible"
                      exit="hidden"
                      transition={{ duration: 0.18 }}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        {item.previewUrl ? (
                          <div className="relative size-11 shrink-0 overflow-hidden rounded-md border border-border/60 bg-muted">
                            <Image
                              src={item.previewUrl}
                              alt={`Pratinjau ${item.file.name}`}
                              fill
                              unoptimized
                              className="object-cover"
                            />
                          </div>
                        ) : (
                          <div className="flex size-11 shrink-0 items-center justify-center rounded-md bg-muted font-mono text-[11px] font-semibold text-foreground/75">
                            {ext}
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <p
                            className="truncate text-sm font-medium text-foreground"
                            title={item.file.name}
                          >
                            {item.file.name}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                            <span className="tabular-nums">
                              {item.status === "uploading"
                                ? `${formatFileSize((item.file.size * item.progress) / 100)} / ${formatFileSize(item.file.size)}`
                                : formatFileSize(item.file.size)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={cn(
                                item.status === "uploading" &&
                                  "font-medium text-primary dark:text-blue-400",
                                (item.status === "completed" ||
                                  item.status === "ready") &&
                                  "font-medium text-emerald-700 dark:text-emerald-400",
                                item.status === "error" &&
                                  "font-medium text-destructive",
                              )}
                            >
                              {item.status === "uploading"
                                ? `Mengunggah ${Math.round(item.progress)}%`
                                : item.status === "completed"
                                  ? "Terunggah"
                                  : item.status === "error"
                                    ? "Gagal diunggah"
                                    : "Siap diunggah"}
                            </span>
                          </div>
                          {item.status === "uploading" ? (
                            <Progress
                              value={item.progress}
                              className="mt-2 h-1.5"
                            />
                          ) : null}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {item.status === "completed" ||
                        item.status === "ready" ? (
                          <CheckCircle2
                            className="size-4 text-emerald-600 dark:text-emerald-400"
                            aria-hidden="true"
                          />
                        ) : item.status === "error" ? (
                          <AlertCircle
                            className="size-4 text-destructive"
                            aria-hidden="true"
                          />
                        ) : null}

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={disabled}
                          aria-label={`Hapus ${item.file.name}`}
                          className="size-9 cursor-pointer rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => onFileRemove(item.id)}
                        >
                          {item.status === "uploading" ? (
                            <X className="size-4" aria-hidden="true" />
                          ) : (
                            <Trash2 className="size-4" aria-hidden="true" />
                          )}
                        </Button>
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          </div>
        ) : null}
      </div>
    );
  },
);
FileUploadCard.displayName = "FileUploadCard";
