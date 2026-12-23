import type { Metadata } from "next";
import { ProgramKerjaDetailView } from "@/components/public/program-kerja/ProgramKerjaDetailView";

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
    title: `${title} | Program Kerja PIKI`,
    description: `Detail program kerja PIKI: ${title}`,
  };
}

export default async function ProgramKerjaDetailPage({ params }: Props) {
  const { slug } = await params;
  return <ProgramKerjaDetailView slug={slug} />;
}
