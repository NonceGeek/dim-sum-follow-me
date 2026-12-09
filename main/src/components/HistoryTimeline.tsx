"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Paper } from "@/components/ui/paper";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

export type HistoryEvent = {
  id: string;
  tag: "buidl" | "milestone";
  /** ISO 8601 */
  date: string;
  title: string;
  description?: string;
  /** Link shown right after the description, e.g. a credited person */
  link?: { label: string; href: string };
  /** Overrides the day shown on the card, e.g. "2025" when only the year is known */
  dateLabel?: string;
  /** Overrides the month heading this event is grouped under */
  groupLabel?: string;
  author?: string;
  shortHash?: string;
  url?: string;
  files?: number;
  insertions?: number;
  deletions?: number;
};

const FILTERS = [
  { value: "all", label: "全部" },
  { value: "milestone", label: "开发里程碑" },
  { value: "buidl", label: "buidl" },
] as const;

type Filter = (typeof FILTERS)[number]["value"];

const TZ = "Asia/Shanghai";

const monthFmt = new Intl.DateTimeFormat("zh-CN", { timeZone: TZ, year: "numeric", month: "long" });
const dayFmt = new Intl.DateTimeFormat("zh-CN", { timeZone: TZ, month: "2-digit", day: "2-digit" });
const timeFmt = new Intl.DateTimeFormat("zh-CN", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function beijingDay(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(iso));
}

export default function HistoryTimeline({ events }: { events: HistoryEvent[] }) {
  const [filter, setFilter] = useState<Filter>("all");

  const stats = useMemo(() => {
    const buidls = events.filter((e) => e.tag === "buidl");
    const days = new Set(buidls.map((e) => beijingDay(e.date)));
    const sortedDays = [...days].sort();
    // Span from the first to the latest buidl, inclusive; avoids Date.now() so SSR and client agree.
    const spanDays = sortedDays.length
      ? Math.round(
          (Date.parse(sortedDays[sortedDays.length - 1]) - Date.parse(sortedDays[0])) / 86_400_000,
        ) + 1
      : 0;
    return {
      buidls: buidls.length,
      milestones: events.length - buidls.length,
      activeDays: days.size,
      spanDays,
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
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "buidl 次数", value: stats.buidls },
          { label: "开发里程碑", value: stats.milestones },
          { label: "活跃天数", value: stats.activeDays },
          { label: "开发跨度（天）", value: stats.spanDays },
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
            {items.map((e) => (
              <li key={e.id} className="relative mb-3 pl-6">
                <span
                  aria-hidden
                  className={`absolute top-4 -left-[7px] size-3 rounded-full border-2 border-ink ${
                    e.tag === "milestone" ? "bg-sticky-yellow" : "bg-paper"
                  }`}
                />
                {e.tag === "milestone" ? (
                  <Paper stock="sticky-yellow" seed={e.id} className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge size="sm" variant="secondary">
                        开发里程碑
                      </Badge>
                      <span className="text-sm text-ink-soft">
                        {e.dateLabel ?? dayFmt.format(new Date(e.date))}
                      </span>
                    </div>
                    <div className="mt-1 text-lg font-bold text-ink">{e.title}</div>
                    {(e.description || e.link) && (
                      <p className="text-ink-soft">
                        {e.description}
                        {e.link && (
                          <a
                            href={e.link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-1 font-bold text-ink underline decoration-pencil-mark underline-offset-2 hover:text-link-hover"
                          >
                            {e.link.label}
                          </a>
                        )}
                      </p>
                    )}
                  </Paper>
                ) : (
                  <Paper stock="card" seed={e.id} className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                      <Badge size="sm">buidl</Badge>
                      <span>
                        {dayFmt.format(new Date(e.date))} {timeFmt.format(new Date(e.date))}
                      </span>
                      {e.author && <span>· {e.author}</span>}
                    </div>
                    <div className="mt-1 break-words text-ink">{e.title}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-ink-soft">
                      {e.url && (
                        <a
                          href={e.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono underline decoration-pencil-mark underline-offset-2 hover:text-ink"
                        >
                          {e.shortHash}
                        </a>
                      )}
                      {e.files ? <span>{e.files} 个文件</span> : null}
                      {e.insertions ? <span className="text-green-700">+{e.insertions}</span> : null}
                      {e.deletions ? <span className="text-red-700">-{e.deletions}</span> : null}
                    </div>
                  </Paper>
                )}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
