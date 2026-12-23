import type { Metadata } from "next";
import { ProgramKerjaPublicView } from "@/components/public/program-kerja/ProgramKerjaPublicView";

export const metadata: Metadata = {
  title: "Program Kerja | PIKI",
  description:
    "Katalog program kerja strategis Persatuan Intelegensia Kristen Indonesia (PIKI) lintas bidang dan wilayah.",
};

export default function ProgramKerjaPage() {
  return <ProgramKerjaPublicView />;
}
