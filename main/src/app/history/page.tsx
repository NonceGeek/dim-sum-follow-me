import type { Metadata } from "next";
import Header from "@/components/Header";
import HistoryTimeline, { type HistoryEvent } from "@/components/HistoryTimeline";
import buildHistory from "@/data/buildHistory.json";
import { DEV_MILESTONES } from "@/data/devMilestones";

export const metadata: Metadata = {
  title: "开发历程 | 跟住读",
  description: "跟住读 | 点心粤语跟读嘅构建同开发历史",
};

const REPO_URL = "https://github.com/NonceGeek/dim-sum-shadowing-game";

export default function HistoryPage() {
  const buidls: HistoryEvent[] = buildHistory.events.map((e) => ({
    id: e.hash,
    tag: "buidl",
    date: e.date,
    title: e.subject,
    author: e.author,
    shortHash: e.shortHash,
    url: `${REPO_URL}/commit/${e.hash}`,
    files: e.files,
    insertions: e.insertions,
    deletions: e.deletions,
  }));

  const milestones: HistoryEvent[] = DEV_MILESTONES.map((m) => {
    const yearOnly = /^\d{4}$/.test(m.date);
    return {
      id: `milestone-${m.date}-${m.title}`,
      tag: "milestone",
      // Noon Beijing time so milestones sort among the same day's buidls.
      date: `${yearOnly ? `${m.date}-01-01` : m.date}T12:00:00+08:00`,
      dateLabel: yearOnly ? m.date : undefined,
      groupLabel: yearOnly ? `${m.date}年` : undefined,
      title: m.title,
      description: m.description,
      link: m.link,
    };
  });

  const events = [...buidls, ...milestones].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  return (
    <div className="pb-12">
      <Header />
      <main className="mx-4 max-w-3xl py-8 sm:mx-6 md:mx-auto md:px-4">
        <div className="mb-8 text-center">
          <h1 className="font-script text-4xl font-bold text-ink">🛠️ 开发历程</h1>
          <p className="mt-2 text-ink-soft">
            由第一行代码到今日，每一次 buidl 都记录喺度～
          </p>
        </div>
        <HistoryTimeline events={events} />
        <p className="mt-8 text-center text-xs text-ink-soft/60">
          构建记录来自 git log，更新于{" "}
          {new Date(buildHistory.generatedAt).toLocaleDateString("zh-CN", {
            timeZone: "Asia/Shanghai",
          })}
        </p>
      </main>
    </div>
  );
}
