import type { planets } from "../db/schema";

type PlanetRow = typeof planets.$inferSelect;

export function planetToApi(p: PlanetRow) {
  return {
    id: p.id,
    name: p.name,
    desc: p.desc,
    url: p.url,
    sectorId: p.sectorId,
    icon: p.icon,
    status: p.status,
    sample: p.sample,
    appearance: {
      type: p.appearanceType,
      size: p.appearanceSize,
      ring: p.appearanceRing,
    },
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}
