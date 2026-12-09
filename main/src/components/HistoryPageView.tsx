import Header from "@/components/Header";
import HistoryTimeline, { type HistoryEvent } from "@/components/HistoryTimeline";
import { DEV_MILESTONES, EVENTS, type DevMilestone } from "@/data/devMilestones";
import type { HistoryFilter } from "@/data/historyFilters";

function toHistoryEvent(m: DevMilestone, tag: HistoryEvent["tag"]): HistoryEvent {
  const [year, month] = m.date.split("-");
  const yearOnly = /^\d{4}$/.test(m.date);
  const monthOnly = /^\d{4}-\d{2}$/.test(m.date);
  const day = yearOnly ? `${m.date}-01-01` : monthOnly ? `${m.date}-01` : m.date;
  return {
    id: `${tag}-${m.date}-${m.title}`,
    tag,
    // Noon Beijing time so the calendar day is the same in every time zone.
    date: `${day}T12:00:00+08:00`,
    dateLabel: yearOnly ? year : monthOnly ? `${Number(month)}月` : undefined,
    groupLabel: yearOnly ? `${year}年` : undefined,
    title: m.title,
    description: m.description,
  };
}

export default function HistoryPageView({ initialFilter = "all" }: { initialFilter?: HistoryFilter }) {
  const events = [
    ...DEV_MILESTONES.map((m) => toHistoryEvent(m, "milestone")),
    ...EVENTS.map((e) => toHistoryEvent(e, "event")),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="pb-12">
      <Header />
      <main className="mx-4 max-w-3xl py-8 sm:mx-6 md:mx-auto md:px-4">
        <div className="mb-8 text-center">
          <h1 className="font-script text-4xl font-bold text-ink">🛠️ 开发历程</h1>
          <p className="mt-2 text-ink-soft">
            由一个 1dea 到今日，每一个里程碑同活动都记录喺度～
          </p>
        </div>
        <HistoryTimeline events={events} initialFilter={initialFilter} />
      </main>
    </div>
  );
}
