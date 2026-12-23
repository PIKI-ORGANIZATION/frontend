"use client";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";

interface GaleriDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  onConfirm: () => void;
}

export function GaleriDeleteDialog({
  open,
  onOpenChange,
  title,
  onConfirm,
}: GaleriDeleteDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Hapus dokumentasi media?"
      description={`Apakah Anda yakin ingin menghapus "${title || "media ini"}"? Aset ini akan dihapus dari galeri dan tidak dapat dibatalkan.`}
      confirmText="Ya, Hapus Media"
      cancelText="Batal"
      variant="destructive"
      onConfirm={() => {
        onConfirm();
        onOpenChange(false);
      }}
    />
  );
}
