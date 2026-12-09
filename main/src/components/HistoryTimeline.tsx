"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Badge } from "@/components/ui/badge";
import { Paper } from "@/components/ui/paper";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { HISTORY_FILTERS, historyFilterPath, type HistoryFilter } from "@/data/historyFilters";

export type HistoryEvent = {
  id: string;
  tag: "milestone" | "event";
  /** ISO 8601 */
  date: string;
  title: string;
  /** Markdown: supports [links](url) and ![images](url) */
  description?: string;
  /** Overrides the day shown on the card, e.g. "2025" when only the year is known */
  dateLabel?: string;
  /** Overrides the month heading this event is grouped under */
  groupLabel?: string;
};

const FILTERS = HISTORY_FILTERS;

type Filter = HistoryFilter;

const TAG_STYLE = {
  milestone: { label: "开发里程碑", stock: "sticky-yellow", dot: "bg-sticky-yellow" },
  event: { label: "活动", stock: "card", dot: "bg-paper" },
} as const;

const LINK_CLASS =
  "font-bold text-ink underline decoration-pencil-mark underline-offset-2 hover:text-link-hover";

// Internal paths stay in the app; external links open in a new tab.
const MARKDOWN_COMPONENTS: Components = {
  a: ({ href = "", children }) =>
    href.startsWith("/") ? (
      <Link href={href} className={LINK_CLASS}>
        {children}
      </Link>
    ) : (
      <a href={href} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
        {children}
      </a>
    ),
  img: ({ src, alt }) =>
    typeof src === "string" ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt ?? ""}
        loading="lazy"
        className="mt-2 block max-h-72 w-auto max-w-full rounded-md border border-pencil-mark object-contain"
      />
    ) : null,
};

const TZ = "Asia/Shanghai";

const monthFmt = new Intl.DateTimeFormat("zh-CN", { timeZone: TZ, year: "numeric", month: "long" });
const dayFmt = new Intl.DateTimeFormat("zh-CN", { timeZone: TZ, month: "2-digit", day: "2-digit" });

export default function HistoryTimeline({
  events,
  initialFilter = "all",
}: {
  events: HistoryEvent[];
  initialFilter?: Filter;
}) {
  const [filter, setFilterState] = useState<Filter>(initialFilter);

  const setFilter = (value: Filter) => {
    setFilterState(value);
    // Keep the address bar on the filter's URL without a navigation.
    window.history.replaceState(null, "", historyFilterPath(value));
    const label = FILTERS.find((f) => f.value === value)?.label;
    // Match the titles set by generateMetadata in app/history.
    document.title =
      value === "all" || !label ? "开发历程 | 跟住读" : `${label} | 开发历程 | 跟住读`;
  };

  const stats = useMemo(() => {
    const milestones = events.filter((e) => e.tag === "milestone").length;
    const years = events.map((e) => new Date(e.date).getUTCFullYear());
    return {
      milestones,
      events: events.length - milestones,
      since: years.length ? Math.min(...years) : "",
    };
  }, [events]);

  const groups = useMemo(() => {
    const shown = filter === "all" ? events : events.filter((e) => e.tag === filter);
    const map = new Map<string, HistoryEvent[]>();
    for (const e of shown) {
      const key = e.groupLabel ?? monthFmt.format(new Date(e.date));
      const list = map.get(key) ?? [];
      list.push(e);
      map.set(key, list);
    }
    return [...map.entries()];
  }, [events, filter]);

  return (
    <div>
      <div className="mb-6 grid grid-cols-3 gap-3">
        {[
          { label: "活动", value: stats.events },
          { label: "开发里程碑", value: stats.milestones },
          { label: "始于", value: stats.since },
        ].map((s, i) => (
          <Paper key={s.label} stock="card" seed={`history-stat-${i}`} className="px-3 py-3 text-center">
            <div className="font-script text-3xl font-bold text-ink">{s.value}</div>
            <div className="text-sm text-ink-soft">{s.label}</div>
          </Paper>
        ))}
      </div>

      <RadioGroup
        value={filter}
        onValueChange={(v) => setFilter(v as Filter)}
        className="mb-6 flex flex-wrap justify-center gap-4"
        aria-label="筛选事件"
      >
        {FILTERS.map((f) => (
          <div key={f.value} className="flex items-center gap-2">
            <RadioGroupItem value={f.value} id={`history-filter-${f.value}`} />
            <Label htmlFor={`history-filter-${f.value}`} className="cursor-pointer">
              {f.label}
            </Label>
          </div>
        ))}
      </RadioGroup>

      {groups.map(([month, items]) => (
        <section key={month} className="mb-8">
          <h2 className="mb-3 font-script text-2xl font-bold text-ink">{month}</h2>
          <ol className="relative ml-3 border-l-2 border-dashed border-pencil-mark">
            {items.map((e) => {
              const style = TAG_STYLE[e.tag];
              return (
                <li key={e.id} className="relative mb-3 pl-6">
                  <span
                    aria-hidden
                    className={`absolute top-4 -left-[7px] size-3 rounded-full border-2 border-ink ${style.dot}`}
                  />
                  <Paper stock={style.stock} seed={e.id} className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge size="sm" variant={e.tag === "event" ? "default" : "secondary"}>
                        {style.label}
                      </Badge>
                      <span className="text-sm text-ink-soft">
                        {e.dateLabel ?? dayFmt.format(new Date(e.date))}
                      </span>
                    </div>
                    <div className="mt-1 text-lg font-bold text-ink">{e.title}</div>
                    {e.description && (
                      <div className="text-ink-soft [&_p+p]:mt-2 [&_strong]:text-ink">
                        <ReactMarkdown remarkPlugins={[remarkGfm]} components={MARKDOWN_COMPONENTS}>
                          {e.description}
                        </ReactMarkdown>
                      </div>
                    )}
                  </Paper>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
