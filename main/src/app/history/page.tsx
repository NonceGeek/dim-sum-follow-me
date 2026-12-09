import type { Metadata } from "next";
import HistoryPageView from "@/components/HistoryPageView";

export const metadata: Metadata = {
  title: "开发历程 | 跟住读",
  description: "跟住读 | 点心粤语跟读嘅开发里程碑同活动",
};

// Event mapping and layout live in HistoryPageView; filtered views are at /history/events and /history/devMilestones.
export default function HistoryPage() {
  return <HistoryPageView />;
}
