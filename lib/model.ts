import { z } from "zod";

export const locales = ["zh", "en"] as const;
export const templates = ["atlas", "orbit", "column", "index", "memo"] as const;
export const palettes = ["forest", "ocean", "clay", "plum"] as const;
export const formats = ["portrait", "square", "wide"] as const;
export const fonts = ["serif", "sans", "mono"] as const;
export type Locale = (typeof locales)[number];
export type Template = (typeof templates)[number];
export type Palette = (typeof palettes)[number];
export type Format = (typeof formats)[number];
export type Font = (typeof fonts)[number];

export const sizes = {
  portrait: [1080, 1440],
  square: [1080, 1080],
  wide: [1600, 900],
} as const;
export const colors = {
  forest: "#305a48",
  ocean: "#365d82",
  clay: "#9e523e",
  plum: "#735273",
};
export const SOURCE_LIMIT = 60000;
export const cardSchema = z.object({
  topic: z.string().trim().min(1).max(32),
  title: z.string().trim().min(1).max(80),
  body: z.string().trim().min(1).max(320),
});
export type Card = z.infer<typeof cardSchema>;
export const cardsSchema = z.array(cardSchema).min(1).max(8);
export const draftSchema = z.object({
  source: z.string().max(SOURCE_LIMIT),
  cards: cardsSchema,
  locale: z.enum(locales),
  template: z.enum(templates),
  palette: z.enum(palettes),
  format: z.enum(formats),
  font: z.enum(fonts),
  index: z.number().int().min(0).max(7),
  baseURL: z.string().max(2048),
  model: z.string().max(160),
});
export type Draft = z.infer<typeof draftSchema>;
export const samples: Record<Locale, Card[]> = {
  zh: [
    {
      topic: "思维方法",
      title: "把注意力留给\n重要的事",
      body: "专注是一种选择。给一件值得做的事留出完整的时间，让思考有机会抵达更深的地方。",
    },
    {
      topic: "环境设计",
      title: "让环境替你做选择",
      body: "在开始之前，把手机放到另一个房间，关闭无关窗口。一个简单的环境，能减少每一次重新进入状态的成本。",
    },
    {
      topic: "行动笔记",
      title: "为专注划出边界",
      body: "选定一个具体的问题，给自己一段不被打断的时间。结束时写下下一步，让明天的开始更容易。",
    },
  ],
  en: [
    {
      topic: "Attention",
      title: "Make room for\nwhat matters",
      body: "Focus begins with a choice. Give one worthwhile idea an unbroken stretch of time and let your thinking go a little deeper.",
    },
    {
      topic: "Environment",
      title: "Let the room do some work",
      body: "Before you begin, put your phone in another room and close unrelated windows. Fewer cues make it easier to return to the same thought.",
    },
    {
      topic: "Practice",
      title: "Give focus a finish line",
      body: "Choose one specific question and protect a block of time for it. Write down the next step before you stop.",
    },
  ],
};
export const exampleSource = (lang: Locale) =>
  samples[lang]
    .map(
      (c) =>
        "## " +
        c.title.replace(/\n/g, lang === "zh" ? "" : " ") +
        "\n\n" +
        c.body,
    )
    .join("\n\n");
export function initialDraft(locale: Locale = "zh"): Draft {
  return {
    locale,
    source: exampleSource(locale),
    cards: samples[locale],
    index: 0,
    template: "atlas",
    palette: "forest",
    font: "serif",
    format: "portrait",
    baseURL: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
  };
}
export function normalizeEndpoint(value: string) {
  const url = new URL(value.trim());
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    (url.protocol !== "https:" && !(local && url.protocol === "http:")) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new Error("URL");
  return url.href.replace(/\/+$/, "");
}
