import type { Metadata } from "next";
import { notFound } from "next/navigation";
import HistoryPageView from "@/components/HistoryPageView";
import { HISTORY_FILTERS, findHistoryFilterBySlug } from "@/data/historyFilters";

// /history/events and /history/devMilestones; unknown slugs 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return HISTORY_FILTERS.filter((f) => f.slug).map((f) => ({ filter: f.slug }));
}

type Props = { params: Promise<{ filter: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const filter = findHistoryFilterBySlug((await params).filter);
  if (!filter) return {};
  return {
    title: `${filter.label} | 开发历程 | 跟住读`,
    description: `跟住读 | 点心粤语跟读嘅${filter.label}`,
  };
}

export default async function HistoryFilterPage({ params }: Props) {
  const filter = findHistoryFilterBySlug((await params).filter);
  if (!filter) notFound();
  return <HistoryPageView initialFilter={filter.value} />;
}
