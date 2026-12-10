import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import Header from "@/components/Header";
import LeaderboardView from "@/components/LeaderboardView";
import { parseLeaderboardCsv } from "@/utils/leaderboard";

export const metadata: Metadata = {
  title: "排行榜 | 点心粤语跟读",
  description: "粤语跟读排行榜",
};

export default function LeaderboardPage() {
  const filePath = path.join(process.cwd(), "public", "leaderboard.csv");
  const content = fs.readFileSync(filePath, "utf-8");
  const entries = parseLeaderboardCsv(content);

  return (
    <div className="pb-12">
      <Header />
      <main className="mx-4 max-w-5xl py-6 sm:mx-6 sm:py-8 md:mx-auto md:px-4">
        <div className="mb-5 text-center sm:mb-8">
          <h1 className="font-script text-3xl font-bold text-ink sm:text-4xl">🏆 排行榜</h1>
          <p className="mt-2 text-sm text-ink-soft sm:text-base">
            按专家评分排序，展示优秀跟读作品，还会不定期发放奖品和证书哦！
          </p>
        </div>

        <LeaderboardView entries={entries} />
      </main>
    </div>
  );
}
