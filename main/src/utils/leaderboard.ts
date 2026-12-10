import { CORPUS_OPTIONS } from "@/data/corpusOptions";

export type LeaderboardEntry = {
  id: string;
  createdAt: string;
  collection: string;
  userName: string;
  sentence: string;
  audio: string;
  aiScore: number;
  expertScore: number;
  expertReview: string;
};

export type RankedLeaderboardEntry = LeaderboardEntry & {
  rank: number;
};

export type LeaderboardCollectionOption = {
  value: string;
  label: string;
  /** Latest entry time in this collection, for ordering the selector */
  latestAt: number;
};

/** Parse CSV dates like 2026/11/16 or 2026/6/27 into a timestamp. */
export function parseLeaderboardTime(value: string): number {
  const m = value.trim().match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})(?:[ T](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
  if (m) {
    return Date.UTC(
      Number(m[1]),
      Number(m[2]) - 1,
      Number(m[3]),
      Number(m[4] ?? 0),
      Number(m[5] ?? 0),
      Number(m[6] ?? 0),
    );
  }
  const t = new Date(value).getTime();
  return Number.isNaN(t) ? 0 : t;
}

function parseLeaderboardLine(line: string): LeaderboardEntry | null {
  const parts = line.split(",");
  // id,created_at,collection,user_name,sentense,audio,ai_score,expert_score,expert_review
  if (parts.length < 9) return null;

  const aiScore = Number(parts[6]);
  const expertScore = Number(parts[7]);
  if (Number.isNaN(aiScore) || Number.isNaN(expertScore)) return null;

  return {
    id: parts[0].trim(),
    createdAt: parts[1].trim(),
    collection: parts[2].trim(),
    userName: parts[3].trim(),
    sentence: parts[4].trim(),
    audio: parts[5].trim(),
    aiScore,
    expertScore,
    expertReview: parts.slice(8).join(",").trim(),
  };
}

export function parseLeaderboardCsv(text: string): LeaderboardEntry[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  return lines
    .slice(1)
    .map(parseLeaderboardLine)
    .filter((entry): entry is LeaderboardEntry => entry !== null);
}

export function collectionLabel(collection: string): string {
  return CORPUS_OPTIONS.find((opt) => opt.value === collection)?.label ?? collection;
}

/** Collections present in the data, newest update first. */
export function listLeaderboardCollections(
  entries: LeaderboardEntry[],
): LeaderboardCollectionOption[] {
  const latestByCollection = new Map<string, number>();
  for (const entry of entries) {
    if (!entry.collection) continue;
    const t = parseLeaderboardTime(entry.createdAt);
    const prev = latestByCollection.get(entry.collection) ?? 0;
    if (t >= prev) latestByCollection.set(entry.collection, t);
  }

  return [...latestByCollection.entries()]
    .map(([value, latestAt]) => ({
      value,
      label: collectionLabel(value),
      latestAt,
    }))
    .sort((a, b) => b.latestAt - a.latestAt || a.label.localeCompare(b.label, "zh-CN"));
}

export function rankLeaderboardEntries(entries: LeaderboardEntry[]): RankedLeaderboardEntry[] {
  const sorted = [...entries].sort((a, b) => {
    if (b.expertScore !== a.expertScore) return b.expertScore - a.expertScore;
    if (b.aiScore !== a.aiScore) return b.aiScore - a.aiScore;
    return parseLeaderboardTime(b.createdAt) - parseLeaderboardTime(a.createdAt);
  });

  return sorted.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));
}

export function formatLeaderboardDate(value: string): string {
  const t = parseLeaderboardTime(value);
  if (!t) return value;
  return new Date(t).toLocaleString("zh-HK", {
    timeZone: "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export function rankLabel(rank: number): string {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return `#${rank}`;
}
