"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import FaqAccordion from "@/components/ui/cue-split-panel-image-synced-faq-features";
import { StatusDotPill } from "@/components/dashboard/ui/dashboard-sheet";
import { FaqApiItem, FAQ_KATEGORI_LABELS } from "@/features/faq/types";
import { getFaqViewStatus } from "@/features/faq/utils";

interface FaqPreviewDialogProps {
  item: FaqApiItem | null;
  onClose: () => void;
}

/** Pratinjau FAQ dengan tampilan yang sama seperti halaman publik. */
export function FaqPreviewDialog({ item, onClose }: FaqPreviewDialogProps) {
  const viewStatus = item ? getFaqViewStatus(item) : null;
  const statusMeta =
    viewStatus === "PUBLISHED"
      ? { label: "Tayang", tone: "positive" as const }
      : viewStatus === "ARCHIVED"
        ? { label: "Arsip", tone: "neutral" as const }
        : { label: "Draf", tone: "warning" as const };

  return (
    <Dialog open={Boolean(item)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl border border-black/[0.04] bg-card p-6 dark:border-transparent sm:max-w-2xl">
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
            Pratinjau FAQ
          </DialogTitle>
          <DialogDescription className="text-[13px] text-muted-foreground">
            Tampilan pertanyaan dan jawaban seperti pada halaman publik.
          </DialogDescription>
        </DialogHeader>

        {item && (
          <div className="space-y-4 pt-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <StatusDotPill label={statusMeta.label} tone={statusMeta.tone} />
              <span className="font-medium text-foreground/80">
                {FAQ_KATEGORI_LABELS[item.kategori] ?? item.kategori}
              </span>
            </div>
            <FaqAccordion
              key={item.uuid}
              eyebrow=""
              defaultOpen={0}
              items={[
                {
                  id: item.uuid,
                  question: item.pertanyaan,
                  answer: item.jawaban,
                },
              ]}
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
