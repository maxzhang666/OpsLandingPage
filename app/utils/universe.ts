import type { UniverseData, UniversePlanet, UniverseSector, RawUniverseResponse, UniverseSettings } from "~/types/universe";

export type { UniverseData, UniversePlanet, UniverseSector, RawUniverseResponse, UniverseSettings };

const STATUS: Record<string, string> = { online: "在线", maintenance: "维护中" };
const LOOK_TYPES = ["gas", "rocky"] as const;
const SIZES = ["s", "m", "l"] as const;
const PALETTE = ["#2EF2C9", "#6CB6FF", "#B9A4FF", "#FFB547", "#FF8FA3"];
const MISC: UniverseSector = { id: "_misc", name: "未分类", en: "MISC", color: "#8B98A5", order: Infinity };

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" ? (v as Record<string, unknown>) : {};
const str = (v: unknown, max: number): string =>
  typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, max) : "";
const hash = (s: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
};
const safeUrl = (v: unknown): string | null => {
  const s = str(v, 2048);
  if (!s || s.startsWith("#")) return null;
  try {
    const u = new URL(s, "https://placeholder.invalid");
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
};
const look = (raw: unknown, id: string) => {
  const a = obj(raw);
  const h = hash(id);
  return {
    type: (LOOK_TYPES as readonly string[]).includes(String(a.type)) ? (a.type as "gas" | "rocky") : LOOK_TYPES[h % 2]!,
    size: (SIZES as readonly string[]).includes(String(a.size)) ? (a.size as "s" | "m" | "l") : SIZES[(h >>> 3) % 3]!,
    ring: typeof a.ring === "boolean" ? a.ring : (h >>> 6) % 4 === 0,
    seed: (h % 1000) / 100,
  };
};

export function buildUniverse(raw: RawUniverseResponse | null | undefined, source: UniverseData["source"], error: string | null = null): UniverseData {
  const data = obj(raw as unknown as Record<string, unknown>);
  const sectorMap = new Map<string, UniverseSector>();

  const rawSectors = Array.isArray(data.sectors) ? data.sectors : [];
  rawSectors.forEach((item, i) => {
    const s = obj(item as Record<string, unknown>);
    const id = str(s.id, 40);
    const name = str(s.name, 20);
    if (!id || !name || sectorMap.has(id)) return;
    sectorMap.set(id, {
      id,
      name,
      en: str(s.en, 24).toUpperCase(),
      color: /^#[0-9a-f]{6}$/i.test(String(s.color)) ? String(s.color) : PALETTE[i % PALETTE.length]!,
      order: Number.isFinite(s.order) ? Number(s.order) : i,
    });
  });

  const planets: UniversePlanet[] = [];
  const rawPlanets = Array.isArray(data.planets) ? data.planets : [];
  rawPlanets.forEach((item) => {
    const p = obj(item as Record<string, unknown>);
    const name = str(p.name, 40);
    const id = str(p.id, 64) || name;
    if (!name || planets.some((x) => x.id === id)) return;
    let sectorId = str(p.sectorId, 40);
    if (!sectorMap.has(sectorId)) {
      if (!sectorMap.has(MISC.id)) sectorMap.set(MISC.id, MISC);
      sectorId = MISC.id;
    }
    planets.push({
      id,
      name,
      sectorId,
      desc: str(p.desc, 160),
      url: safeUrl(p.url) ?? "",
      icon: str(p.icon, 24),
      status: STATUS[String(p.status)] ? (p.status as "online" | "maintenance") : "online",
      sample: p.sample === true,
      look: look(p.appearance, id),
    });
  });

  const sectors = [...sectorMap.values()]
    .filter((s) => planets.some((p) => p.sectorId === s.id))
    .sort((a, b) => a.order - b.order);
  const sectorById = new Map(sectors.map((s) => [s.id, s]));
  const planetById = new Map(planets.map((p) => [p.id, p]));
  const bySector = new Map(sectors.map((s) => [s.id, planets.filter((p) => p.sectorId === s.id)]));

  return {
    source,
    error,
    sectors,
    planets,
    sector: (id) => sectorById.get(id),
    planet: (id) => planetById.get(id),
    planetsIn: (id) => bySector.get(id) ?? [],
    statusText: (p) => STATUS[p.status] ?? STATUS.online!,
  };
}

export const DEFAULT_SETTINGS: UniverseSettings = {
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

export function mergeSettings(raw?: Partial<UniverseSettings> | null): UniverseSettings {
  return { ...DEFAULT_SETTINGS, ...(raw ?? {}) };
}
