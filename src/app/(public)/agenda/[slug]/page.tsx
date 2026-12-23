import type { Metadata } from "next";
import { AgendaDetailView } from "@/components/public/agenda/AgendaDetailView";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const title = slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  return {
    title: `${title} | Agenda PIKI`,
    description: `Detail agenda kegiatan PIKI: ${title}`,
  };
}

export default async function AgendaDetailPage({ params }: Props) {
  const { slug } = await params;
  return <AgendaDetailView slug={slug} />;
}
