/**
 * App history source for GET /api/history.
 * Keep in sync with main/src/data/devMilestones.ts (DEV_MILESTONES + EVENTS).
 */

export type HistoryEntry = {
  /** YYYY-MM-DD, or YYYY-MM / YYYY when only the month or year is known */
  date: string;
  title: string;
  /** Markdown: supports [links](url) and ![images](url) */
  description?: string;
};

/** Development milestones shown as tag "milestone" on /history. */
export const DEV_MILESTONES: HistoryEntry[] = [
  {
    date: "2025",
    title: "1dea & 第一版",
    description:
      "跟读游戏嘅 1dea 同第一个版本来自 [Ben（@CodeBennn）](https://github.com/CodeBennn)",
  },
  {
    date: "2026-06-01",
    title: "项目启动",
    description: "跟住读 | 点心粤语跟读正式开工。",
  },
  {
    date: "2026-06-11",
    title: "跟读页面 & 评分",
    description: "上线跟读页面同评分计算。",
  },
  {
    date: "2026-06-14",
    title: "超自由跟读",
    description: "支持上传自己嘅音频同文本跟读。",
  },
  {
    date: "2026-06-28",
    title: "排行榜",
    description: "跟读结果可以提交到排行榜。",
  },
  {
    date: "2026-07-16",
    title: "手机适配",
    description: "适配手机，并支持由文本生成音频。",
  },
  {
    date: "2026-07-23",
    title: "闯关模式 & 视频跟读",
    description: "新增闯关页面、录音播放器，自由跟读支持视频模式。",
  },
  {
    date: "2026-09-09",
    title: "粤普识别 v1.0",
    description: "自动识别用户讲嘅系粤语定普通话。",
  },
  {
    date: "2026-10-27",
    title: "音频直传 OSS",
    description: "录音先上传到 OSS 再识别，更稳定。",
  },
  {
    date: "2026-11-16",
    title: "排行榜播放",
    description: "排行榜可以直接播放跟读作品。",
  },
  {
    date: "2026-11-21",
    title: "全新界面",
    description: "换上手绘纸张风格嘅新 UI。",
  },
  {
    date: "2026-11-24",
    title: "经典台词跟读大赛 | 高交会",
    description: "新增经典粤片台词合集同 55 寸电视海报页。",
  },
  {
    date: "2026-12-03",
    title: "说明书 & 自动停录",
    description: "上线说明书页面；录音会喺参考音频长度后 3 秒自动停止。",
  },
  {
    date: "2026-12-08",
    title: "常见点心 & 分享合集",
    description: "新增常见点心合集；每个合集都有独立链接同二维码分享。",
  },
];

/** Offline / community events shown as tag "event" on /history. */
export const EVENTS: HistoryEntry[] = [
  {
    date: "2026-07-26",
    title: "广州图书馆线下公益课堂",
    description:
      "[粤韵诵经典，声读岭南春 —— 粤语语料库建设与大模型评测重点实验室联合广州图书馆举办粤语古诗公益课堂](https://mp.weixin.qq.com/s/4pmGN1st9SCTwothv-Y8Zg)",
  },
  {
    date: "2026-11-26",
    title: "经典台词跟读大赛 | 高交会线下版",
    description:
      "喺高交会现场摆擂台，扫码挑战经典粤片台词，[睇活动海报](/post)。共计 1000+ 次体验。",
  },
];

/** Same filter options as main/src/data/historyFilters.ts */
export const HISTORY_FILTERS = [
  { value: "all", label: "全部", slug: "" },
  { value: "event", label: "活动", slug: "events" },
  { value: "milestone", label: "开发里程碑", slug: "devMilestones" },
] as const;

export type HistoryTag = "milestone" | "event";
export type HistoryFilter = (typeof HISTORY_FILTERS)[number]["value"];
