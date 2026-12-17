/**
 * History API helpers — same event shape as HistoryTimeline / HistoryPageView.
 */
import type { Context } from "https://deno.land/x/oak@v12.6.1/mod.ts";
import {
  DEV_MILESTONES,
  EVENTS,
  HISTORY_FILTERS,
  type HistoryEntry,
  type HistoryFilter,
  type HistoryTag,
} from "./history_data.ts";

/** Matches main/src/components/HistoryTimeline.tsx `HistoryEvent`. */
export type HistoryEvent = {
  id: string;
  tag: HistoryTag;
  /** ISO 8601 with +08:00 noon so the calendar day is stable across time zones */
  date: string;
  title: string;
  /** Markdown: supports [links](url) and ![images](url) */
  description?: string;
  /** Overrides the day shown on the card, e.g. "2025" when only the year is known */
  dateLabel?: string;
  /** Overrides the month heading this event is grouped under */
  groupLabel?: string;
};

export type HistoryStats = {
  milestones: number;
  events: number;
  since: number | "";
};

function toHistoryEvent(entry: HistoryEntry, tag: HistoryTag): HistoryEvent {
  const [year, month] = entry.date.split("-");
  const yearOnly = /^\d{4}$/.test(entry.date);
  const monthOnly = /^\d{4}-\d{2}$/.test(entry.date);
  const day = yearOnly
    ? `${entry.date}-01-01`
    : monthOnly
    ? `${entry.date}-01`
    : entry.date;
  return {
    id: `${tag}-${entry.date}-${entry.title}`,
    tag,
    // Noon Beijing time so the calendar day is the same in every time zone.
    date: `${day}T12:00:00+08:00`,
    dateLabel: yearOnly ? year : monthOnly ? `${Number(month)}月` : undefined,
    groupLabel: yearOnly ? `${year}年` : undefined,
    title: entry.title,
    description: entry.description,
  };
}

export function buildHistoryEvents(): HistoryEvent[] {
  return [
    ...DEV_MILESTONES.map((m) => toHistoryEvent(m, "milestone")),
    ...EVENTS.map((e) => toHistoryEvent(e, "event")),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function computeHistoryStats(events: HistoryEvent[]): HistoryStats {
  const milestones = events.filter((e) => e.tag === "milestone").length;
  const years = events.map((e) => new Date(e.date).getUTCFullYear());
  return {
    milestones,
    events: events.length - milestones,
    since: years.length ? Math.min(...years) : "",
  };
}

/** Accept tag= / filter= as all|milestone|event, or URL slugs events|devMilestones. */
export function parseHistoryFilter(raw: string | null): HistoryFilter | null {
  if (raw == null || raw.trim() === "") return "all";
  const value = raw.trim();
  if (value === "all" || value === "milestone" || value === "event") {
    return value;
  }
  const bySlug = HISTORY_FILTERS.find((f) => f.slug && f.slug === value);
  return bySlug?.value ?? null;
}

export function filterHistoryEvents(
  events: HistoryEvent[],
  filter: HistoryFilter,
): HistoryEvent[] {
  if (filter === "all") return events;
  return events.filter((e) => e.tag === filter);
}

export function handleHistory(context: Context) {
  const url = context.request.url;
  const raw =
    url.searchParams.get("tag") ??
    url.searchParams.get("filter") ??
    null;
  const filter = parseHistoryFilter(raw);
  if (filter == null) {
    context.response.status = 400;
    context.response.body = {
      error:
        'invalid filter; use tag/filter=all|milestone|event (or slug events|devMilestones)',
    };
    return;
  }

  const all = buildHistoryEvents();
  const data = filterHistoryEvents(all, filter);
  const stats = computeHistoryStats(all);

  context.response.body = {
    data,
    count: data.length,
    filter,
    stats,
    filters: HISTORY_FILTERS.map(({ value, label, slug }) => ({
      value,
      label,
      slug,
    })),
  };
}
