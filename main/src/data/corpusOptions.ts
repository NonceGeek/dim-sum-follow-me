// Collections on the home page. `slug` is the shareable path, e.g. https://fo.aidimsum.com/dimsum
export const CORPUS_OPTIONS = [
  {
    value: "jingdiantaici",
    slug: "jingdiantaici",
    label: "经典台词跟读大赛 | 高交会",
    description: "经典粤片，你睇过；经典台词，来试下？",
  },
  {
    value: "dianxin",
    slug: "dimsum",
    label: "常见点心",
    description: "饮茶必点嘅粤式点心名，虾饺烧卖叉烧包，一起学住讲，内容由范兰德老师团队提供~",
  },
  {
    value: "gushiji",
    slug: "gushiji",
    label: "古诗集",
    description: "经典古诗词粤语诵读，含苏轼「食荔枝」及 20 首名篇，内容由广州大学粤播专业曾老师团队提供🌹~",
  },
  {
    value: "wanjui",
    slug: "wanjui",
    label: "粤语高频生活场景合集",
    description: "粤语高频生活场景合集，接地气的日常粤语对话😎~",
  },
  // { value: "tongyao", label: "广府童谣" },
  {
    value: "gfxm1",
    slug: "gfxm1",
    label: "功夫熊猫1",
    description: "来自动画「功夫熊猫1」的语料合集，适合小朋友学习😎~",
  },
] as const;

export type CorpusOption = (typeof CORPUS_OPTIONS)[number];
export type CorpusId = CorpusOption["value"];

export function findCorpusBySlug(slug: string): CorpusOption | undefined {
  return CORPUS_OPTIONS.find((opt) => opt.slug === slug);
}
