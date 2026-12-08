import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CorpusHome from "@/components/CorpusHome";
import { CORPUS_OPTIONS, findCorpusBySlug } from "@/data/corpusOptions";

// Shareable collection pages, e.g. /dimsum. Unknown slugs 404 instead of rendering.
export const dynamicParams = false;

export function generateStaticParams() {
  return CORPUS_OPTIONS.map((opt) => ({ corpus: opt.slug }));
}

type Props = { params: Promise<{ corpus: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const corpus = findCorpusBySlug((await params).corpus);
  if (!corpus) return {};
  const title = `${corpus.label} | 跟住读`;
  return {
    title,
    description: corpus.description,
    openGraph: { title, description: corpus.description },
  };
}

export default async function CorpusPage({ params }: Props) {
  const corpus = findCorpusBySlug((await params).corpus);
  if (!corpus) notFound();
  return <CorpusHome initialCorpusId={corpus.value} />;
}
