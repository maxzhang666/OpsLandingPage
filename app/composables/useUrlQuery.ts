type QueryValue = string | string[];

export function useUrlQuery() {
  const route = useRoute();
  const router = useRouter();

  const get = (key: string): string => {
    const v = route.query[key];
    return typeof v === "string" ? v : Array.isArray(v) ? (v[0] ?? "") : "";
  };

  const getList = (key: string): string[] => {
    const v = route.query[key];
    const raw = Array.isArray(v) ? v : typeof v === "string" ? [v] : [];
    return raw
      .flatMap((x) => (typeof x === "string" ? x.split(",") : []))
      .filter(Boolean);
  };

  const set = (patch: Record<string, QueryValue | null>) => {
    const next: Record<string, string> = {};
    for (const [k, v] of Object.entries(route.query)) {
      if (typeof v === "string") next[k] = v;
    }
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "" || (Array.isArray(v) && v.length === 0)) delete next[k];
      else next[k] = Array.isArray(v) ? v.join(",") : v;
    }
    router.replace({ query: next });
  };

  return { get, getList, set };
}
