import type { Metadata } from "next";
import { SatuDataPublicView } from "@/components/public/satu-data/SatuDataPublicView";

export const metadata: Metadata = {
  title: "Satu Data | PIKI",
  description:
    "Portal transparansi statistik agregat nasional keanggotaan, persebaran wilayah DPD & DPC, serta bidang profesi PIKI.",
};

export default function SatuDataPage() {
  return <SatuDataPublicView />;
}
