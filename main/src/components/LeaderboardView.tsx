"use client";

import { useMemo, useState } from "react";
import LeaderboardPlayButton from "@/components/LeaderboardPlayButton";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Paper } from "@/components/ui/paper";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  collectionLabel,
  formatLeaderboardDate,
  listLeaderboardCollections,
  rankLabel,
  rankLeaderboardEntries,
  type LeaderboardEntry,
  type RankedLeaderboardEntry,
} from "@/utils/leaderboard";

function rankRowClass(rank: number): string {
  if (rank === 1) return "bg-hi/35";
  if (rank === 2) return "bg-sticky-blue/40";
  if (rank === 3) return "bg-sticky-orange/35";
  return "";
}

const ALL_COLLECTIONS = "";

function LeaderboardCard({
  entry,
  showCollection,
}: {
  entry: RankedLeaderboardEntry;
  showCollection: boolean;
}) {
  return (
    <Paper
      stock="card"
      seed={`lb-card-${entry.id}`}
      className={`p-3 ${rankRowClass(entry.rank)}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-lg font-bold">{rankLabel(entry.rank)}</span>
            <span className="font-bold text-ink">{entry.userName}</span>
            {showCollection && (
              <span className="text-sm text-ink-soft">
                · {collectionLabel(entry.collection)}
              </span>
            )}
          </div>
          <p className="mt-1 break-words text-[15px] text-ink">{entry.sentence}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <div className="text-right">
            <div className="ll-num font-script text-2xl font-bold text-orange-text">
              {entry.expertScore}
            </div>
            <div className="text-xs text-ink-soft">专家 · AI {entry.aiScore}</div>
          </div>
          {entry.audio ? <LeaderboardPlayButton src={entry.audio} /> : null}
        </div>
      </div>
      {entry.expertReview && (
        <p className="mt-2 break-words text-sm font-bold text-ink">{entry.expertReview}</p>
      )}
      <p className="mt-1 text-xs text-pencil-text">
        {formatLeaderboardDate(entry.createdAt)}
      </p>
    </Paper>
  );
}

export default function LeaderboardView({ entries }: { entries: LeaderboardEntry[] }) {
  // Collections ordered by the latest update in each one; "" means the overall board.
  const collections = useMemo(() => listLeaderboardCollections(entries), [entries]);
  const [collectionId, setCollectionId] = useState(ALL_COLLECTIONS);
  const showCollection = collectionId === ALL_COLLECTIONS;

  const ranked = useMemo(() => {
    const filtered = showCollection
      ? entries
      : entries.filter((e) => e.collection === collectionId);
    return rankLeaderboardEntries(filtered);
  }, [entries, collectionId, showCollection]);

  if (entries.length === 0) {
    return (
      <Paper stock="card" className="px-6 py-10 text-center text-ink-soft">
        暂无排行榜数据
      </Paper>
    );
  }

  return (
    <div>
      <div className="mb-4 flex min-w-0 items-center gap-2 sm:justify-end">
        <Label htmlFor="leaderboard-collection" className="shrink-0">
          切换合集：
        </Label>
        <NativeSelect
          id="leaderboard-collection"
          className="min-w-0 flex-1 sm:flex-none sm:max-w-xs"
          value={collectionId}
          onChange={(e) => setCollectionId(e.target.value)}
        >
          <NativeSelectOption value={ALL_COLLECTIONS}>总榜</NativeSelectOption>
          {collections.map((opt) => (
            <NativeSelectOption key={opt.value} value={opt.value}>
              {opt.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      {ranked.length === 0 ? (
        <Paper stock="card" className="px-6 py-10 text-center text-ink-soft">
          呢个合集仲未有排行榜数据
        </Paper>
      ) : (
        <>
          {/* mobile: one card per entry */}
          <ul className="flex flex-col gap-3 sm:hidden">
            {ranked.map((entry) => (
              <li key={entry.id}>
                <LeaderboardCard entry={entry} showCollection={showCollection} />
              </li>
            ))}
          </ul>

          {/* desktop: table */}
          <Paper
            stock="paper"
            tape="both"
            tilt={false}
            className="hidden overflow-x-auto px-2 py-4 sm:block sm:px-4"
          >
            <Table className="min-w-[760px]">
              <TableHeader>
                <TableRow>
                  <TableHead>排名</TableHead>
                  <TableHead>用户</TableHead>
                  {showCollection && <TableHead>合集</TableHead>}
                  <TableHead>跟读句子</TableHead>
                  <TableHead>AI 评分</TableHead>
                  <TableHead>专家评分</TableHead>
                  <TableHead>专家评语</TableHead>
                  <TableHead>录音</TableHead>
                  <TableHead>时间</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ranked.map((entry) => (
                  <TableRow key={entry.id} className={rankRowClass(entry.rank)}>
                    <TableCell className="text-lg font-bold">
                      {rankLabel(entry.rank)}
                    </TableCell>
                    <TableCell className="font-bold">{entry.userName}</TableCell>
                    {showCollection && (
                      <TableCell className="whitespace-nowrap text-ink-soft">
                        {collectionLabel(entry.collection)}
                      </TableCell>
                    )}
                    <TableCell className="max-w-xs whitespace-normal">
                      {entry.sentence}
                    </TableCell>
                    <TableCell className="ll-num text-ink-soft">{entry.aiScore}</TableCell>
                    <TableCell className="ll-num text-lg font-bold text-orange-text">
                      {entry.expertScore}
                    </TableCell>
                    <TableCell className="max-w-xs whitespace-normal text-ink-soft">
                      {entry.expertReview || "—"}
                    </TableCell>
                    <TableCell>
                      {entry.audio ? (
                        <LeaderboardPlayButton src={entry.audio} />
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-pencil-text">
                      {formatLeaderboardDate(entry.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </>
      )}
    </div>
  );
}
