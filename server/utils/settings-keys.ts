export const SETTINGS_KEYS = [
  "siteTitle",
  "siteDescription",
  "brandName",
  "contactEmail",
  "heroTitle",
  "heroSub",
  "ctaTitle",
  "ctaDesc",
  "ctaEmailSubject",
  "footerText",
] as const;

export type SettingsKey = (typeof SETTINGS_KEYS)[number];

export const DEFAULT_SETTINGS: Record<SettingsKey, string> = {
  siteTitle: "CSM Technology · AI 工具实验室",
  siteDescription: "CSM Technology 团队的 AI 能力展示与内部工具导航。",
  brandName: "CSM Technology",
  contactEmail: "",
  heroTitle: "这里有一小片<hl>AI 宇宙</hl>",
  heroSub: "每一颗星球，都是我们用 AI 做出来、正在用的小工具。拖动星图四处看看，点一颗降落上去。",
  ctaTitle: "有重复性工作？交给 AI 试试。",
  ctaDesc: "把你的场景告诉我们，一起评估能不能做成下一个工具。",
  ctaEmailSubject: "AI 工具需求",
  footerText: "AI Lab",
};
