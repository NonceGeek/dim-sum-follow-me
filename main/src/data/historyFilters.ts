// Filters on /history; each one has its own shareable URL.
export const HISTORY_FILTERS = [
  { value: "all", label: "全部", slug: "" },
  { value: "event", label: "活动", slug: "events" },
  { value: "milestone", label: "开发里程碑", slug: "devMilestones" },
] as const;

export type HistoryFilter = (typeof HISTORY_FILTERS)[number]["value"];

export function historyFilterPath(value: HistoryFilter): string {
  const slug = HISTORY_FILTERS.find((f) => f.value === value)?.slug;
  return slug ? `/history/${slug}` : "/history";
}

export function findHistoryFilterBySlug(slug: string) {
  return HISTORY_FILTERS.find((f) => f.slug && f.slug === slug);
}
