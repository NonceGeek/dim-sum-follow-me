// 常见点心
type DianxinQuestion = {
  /** Stable id for APIs / store; not shown in the UI */
  id: string;
  content: string;
  originalText: string;
  yueText: string;
  audioUrl?: string;
  /** 点心介绍（markdown），末尾附卡片图 */
  intro?: string;
};

// Card pics: public/dimsum/<originalText>.webp
function dimsumImageUrl(name: string): string {
  return `/dimsum/${encodeURIComponent(name)}.webp`;
}

// TTS audio: public/audio/dimsum/<originalText>.wav (scripts/generate-dimsum-audio.mjs)
function dimsumAudioUrl(name: string): string {
  return `/audio/dimsum/${encodeURIComponent(name)}.wav`;
}

function dimsumIntro(name: string, text: string): string {
  return `${text}\n![${name}](${dimsumImageUrl(name)})`;
}

const categoryDianxin: {
  key: string;
  name: string;
  questions: DianxinQuestion[];
}[] = [
  {
    key: "dianxin-zheng",
    name: "蒸点",
    questions: [
      {
        id: "dianxin-xiajiao",
        content: "蝦(haa1)餃(gaau2)",
        originalText: "虾饺",
        yueText: "蝦餃",
        audioUrl: dimsumAudioUrl("虾饺"),
        intro: dimsumIntro(
          "虾饺",
          "**虾饺**是广式茶楼「四大天王」之首。澄面皮蒸到**晶莹剔透**，包住整只鲜虾，讲究皮薄、馅靓、褶多。",
        ),
      },
      {
        id: "dianxin-chashaobao",
        content: "叉(caa1)燒(siu1)包(baau1)",
        originalText: "叉烧包",
        yueText: "叉燒包",
        audioUrl: dimsumAudioUrl("叉烧包"),
        intro: dimsumIntro(
          "叉烧包",
          "**叉烧包**同样系「四大天王」之一。蒸熟后顶部自然**爆开似笑口**，露出蜜汁叉烧馅，面皮松软微甜。",
        ),
      },
      {
        id: "dianxin-zhengpaigu",
        content: "蒸(zing1)排(paai4)骨(gwat1)",
        originalText: "蒸排骨",
        yueText: "蒸排骨",
        audioUrl: dimsumAudioUrl("蒸排骨"),
        intro: dimsumIntro(
          "蒸排骨",
          "**蒸排骨**用**豆豉、蒜蓉**腌过再清蒸，肉质嫩滑、豉香浓郁，系饮茶必叫嘅小笼蒸点。",
        ),
      },
      {
        id: "dianxin-changfen",
        content: "腸(coeng2)粉(fan2)",
        originalText: "肠粉",
        yueText: "腸粉",
        audioUrl: dimsumAudioUrl("肠粉"),
        intro: dimsumIntro(
          "肠粉",
          "**肠粉**由米浆蒸成薄薄嘅粉皮，卷住虾仁、牛肉或者叉烧，再淋上**甜豉油**。广州西关嘅布拉肠最出名。",
        ),
      },
      {
        id: "dianxin-malagao",
        content: "馬(maa5)拉(laai1)糕(gou1)",
        originalText: "马拉糕",
        yueText: "馬拉糕",
        audioUrl: dimsumAudioUrl("马拉糕"),
        intro: dimsumIntro(
          "马拉糕",
          "**马拉糕**系传统发酵蒸糕，据说源自马来西亚，所以叫「马拉」。用红糖制成，**松软有蜂窝孔**，带淡淡蛋香。",
        ),
      },
    ],
  },
  {
    key: "dianxin-jianzha",
    name: "煎炸点",
    questions: [
      {
        id: "dianxin-xianshuijiao",
        content: "鹹(haam4)水(seoi2)角(gok3)",
        originalText: "咸水角",
        yueText: "鹹水角",
        audioUrl: dimsumAudioUrl("咸水角"),
        intro: dimsumIntro(
          "咸水角",
          "**咸水角**用糯米粉做皮，包住猪肉、虾米、冬菇等咸馅，炸到**外脆内软**，口感烟韧，皮微甜馅带咸。",
        ),
      },
      {
        id: "dianxin-luobogao",
        content: "蘿(lo4)蔔(baak6)糕(gou1)",
        originalText: "萝卜糕",
        yueText: "蘿蔔糕",
        audioUrl: dimsumAudioUrl("萝卜糕"),
        intro: dimsumIntro(
          "萝卜糕",
          "**萝卜糕**用白萝卜丝同粘米粉蒸成，加入腊肠、虾米，切件**煎至两面金黄**。新年食寓意「步步高升」。",
        ),
      },
    ],
  },
  {
    key: "dianxin-tian",
    name: "甜点",
    questions: [
      {
        id: "dianxin-danta",
        content: "蛋(daan6)撻(taat1)",
        originalText: "蛋挞",
        yueText: "蛋撻",
        audioUrl: dimsumAudioUrl("蛋挞"),
        intro: dimsumIntro(
          "蛋挞",
          "**蛋挞**有酥皮同牛油皮两种挞壳，蛋浆**香滑嫩口**，茶楼同茶餐厅都有，啱啱出炉最好食。",
        ),
      },
      {
        id: "dianxin-liushabao",
        content: "流(lau4)沙(saa1)包(baau1)",
        originalText: "流沙包",
        yueText: "流沙包",
        audioUrl: dimsumAudioUrl("流沙包"),
        intro: dimsumIntro(
          "流沙包",
          "**流沙包**嘅馅用咸蛋黄同牛油调成，蒸好一揸开就会**流出金黄馅料**，咸甜交织，食嘅时候小心热。",
        ),
      },
      {
        id: "dianxin-qiancenggao",
        content: "千(cin1)層(cang4)糕(gou1)",
        originalText: "千层糕",
        yueText: "千層糕",
        audioUrl: dimsumAudioUrl("千层糕"),
        intro: dimsumIntro(
          "千层糕",
          "**千层糕**一层面皮一层咸蛋黄或椰丝砂糖，**层层叠起**再蒸，切开层次分明，甜而不腻。",
        ),
      },
    ],
  },
];

export type CategoryDianxin = (typeof categoryDianxin)[number];
export default categoryDianxin;
