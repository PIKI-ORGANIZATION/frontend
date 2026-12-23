import type { Metadata } from "next";
import { AgendaPublicView } from "@/components/public/agenda/AgendaPublicView";

export const metadata: Metadata = {
  title: "Agenda Kegiatan | PIKI",
  description:
    "Jadwal agenda kegiatan, seminar, rapat kerja, dan aksi sosial Persatuan Intelegensia Kristen Indonesia (PIKI).",
};

export default function AgendaPage() {
  return <AgendaPublicView />;
}
