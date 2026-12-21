export interface UniverseSector {
  id: string;
  name: string;
  en: string;
  color: string;
  order: number;
}

export interface UniversePlanet {
  id: string;
  name: string;
  desc: string;
  url: string;
  sectorId: string;
  icon: string;
  status: "online" | "maintenance";
  sample: boolean;
  look: {
    type: "gas" | "rocky";
    size: "s" | "m" | "l";
    ring: boolean;
    seed: number;
  };
}

export interface UniverseSettings {
  siteTitle: string;
  siteDescription: string;
  brandName: string;
  contactEmail: string;
  heroTitle: string;
  heroSub: string;
  ctaTitle: string;
  ctaDesc: string;
  ctaEmailSubject: string;
  footerText: string;
}

export interface UniverseData {
  source: "remote" | "fallback";
  error: string | null;
  sectors: UniverseSector[];
  planets: UniversePlanet[];
  sector: (id: string) => UniverseSector | undefined;
  planet: (id: string) => UniversePlanet | undefined;
  planetsIn: (id: string) => UniversePlanet[];
  statusText: (p: UniversePlanet) => string;
}

export interface RawUniverseResponse {
  version: number;
  sectors: Array<{ id: string; name: string; en?: string; color?: string; order?: number }>;
  planets: Array<{
    id: string;
    name: string;
    desc?: string;
    url?: string;
    sectorId?: string;
    icon?: string;
    status?: string;
    sample?: boolean;
    appearance?: { type?: string; size?: string; ring?: boolean };
  }>;
  settings?: Partial<UniverseSettings>;
}
