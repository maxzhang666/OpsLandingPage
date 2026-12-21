<script setup lang="ts">
import type { UniverseData, UniverseSettings, UniversePlanet } from "~/types/universe";

const props = defineProps<{ universe: UniverseData; settings: UniverseSettings }>();
const starMapRef = ref<{ locate: (id: string) => void } | null>(null);

const search = ref("");
const activeCat = ref("");
const meta = ref(`共 ${props.universe.planets.length} 个工具 · 当前显示 ${props.universe.planets.length} 个`);
let metaTimer = 0;

const ICON_PATHS: Record<string, string> = {
  doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h6"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M9 7h6"/>',
  code: '<path d="m8 8-4 4 4 4"/><path d="m16 8 4 4-4 4"/><path d="m14 5-4 14"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  pulse: '<path d="M3 12h4l2-6 4 12 2-6h6"/>',
  chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16v-5M12 16V8M16 16v-3"/>',
  file: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h6M9 16h4"/>',
  arrow: '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
  dot: '<circle cx="12" cy="12" r="8"/>',
};
const icon = (name: string, cls = "") =>
  `<svg class="od-icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ICON_PATHS.dot}</svg>`;

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

const sectors = computed(() => [{ id: "", name: "全部" }, ...props.universe.sectors]);

const matches = (t: UniversePlanet, q: string) =>
  !q || [t.name, t.desc, props.universe.sector(t.sectorId)?.name ?? ""].some((v) => v.toLowerCase().includes(q));

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  return props.universe.planets.filter(
    (t) => (activeCat.value === "" || t.sectorId === activeCat.value) && matches(t, q)
  );
});

watch(filtered, (list) => {
  clearTimeout(metaTimer);
  meta.value = `共 ${props.universe.planets.length} 个工具 · 当前显示 ${list.length} 个`;
});

const gridHtml = computed(() => {
  return filtered.value
    .map((t, i) => {
      const sec = props.universe.sector(t.sectorId)!;
      const go = t.url
        ? `href="${esc(t.url)}" target="_blank" rel="noopener noreferrer"`
        : `href="#tools" data-unset="${esc(t.id)}"`;
      return `<li><article class="tool-card" style="--i:${i};--sector:${sec.color}">
        <div class="tool-top">
          <span class="tool-glyph">${icon(t.icon)}</span>
          ${t.sample ? '<span class="tool-sample">示例</span>' : ""}
          <span class="tool-cat">${esc(sec.name)}星区</span>
        </div>
        <h3 class="tool-name">${esc(t.name)}</h3>
        <p class="tool-desc od-clamp-2">${esc(t.desc)}</p>
        <div class="tool-foot">
          <span class="status" data-status="${t.status}">${props.universe.statusText(t)}</span>
          <button class="link-btn" type="button" data-locate="${esc(t.id)}" aria-label="在星图中定位${esc(t.name)}">星图定位</button>
          <a class="link-btn is-go" ${go} aria-label="前往${esc(t.name)}">前往 ${icon("arrow")}</a>
        </div>
      </article></li>`;
    })
    .join("");
});

const onGridClick = (e: MouseEvent) => {
  const target = e.target as HTMLElement;
  const loc = target.closest<HTMLElement>("[data-locate]");
  if (loc) {
    document.getElementById("hero")?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => starMapRef.value?.locate(loc.dataset.locate!), 450);
    return;
  }
  const link = target.closest<HTMLElement>("[data-unset]");
  if (!link) return;
  e.preventDefault();
  const t = props.universe.planet(link.dataset.unset!);
  clearTimeout(metaTimer);
  meta.value = `「${t?.name}」${t?.sample ? "是示例工具，真实" : "的"}链接尚未配置。`;
  metaTimer = window.setTimeout(() => {
    meta.value = `共 ${props.universe.planets.length} 个工具 · 当前显示 ${filtered.value.length} 个`;
  }, 3200);
};

const clearAll = () => {
  search.value = "";
  activeCat.value = "";
  const el = document.getElementById("tool-search") as HTMLInputElement | null;
  el?.focus();
};

const noteText = computed(() => {
  if (props.universe.source === "fallback") return "星球配置加载失败，当前显示内置数据。";
  if (props.universe.planets.some((t) => t.sample)) return "当前为示例星球，正式上线前替换为真实工具清单。";
  return "";
});
</script>

<template>
  <section class="section tools-section" id="tools" aria-labelledby="tools-title">
    <div class="wrap">
      <div class="section-head reveal is-in">
        <span class="eyebrow">Planet Index</span>
        <h2 id="tools-title">星球清单</h2>
        <p>星图之外的直达入口。搜索名称或用途，点开即用，也可以回到星图里定位。</p>
        <p class="note" id="tools-note" :hidden="!noteText">{{ noteText }}</p>
      </div>

      <div class="toolbar">
        <div class="search">
          <svg class="od-icon search-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <label class="sr-only" for="tool-search">搜索工具</label>
          <input id="tool-search" v-model="search" type="search" placeholder="搜索工具名称、用途或星区" autocomplete="off" enterkeyhint="search" @keydown.escape="search = ''">
          <span class="kbd" aria-hidden="true">/</span>
        </div>
        <div class="filters od-rail" role="group" aria-label="按分类筛选" id="tool-filters">
          <button
            v-for="s in sectors"
            :key="s.id"
            class="chip-btn"
            type="button"
            :data-cat="s.id"
            :aria-pressed="s.id === activeCat ? 'true' : 'false'"
            :style="s.id ? { '--sector': universe.sector(s.id)?.color } : {}"
            @click="activeCat = s.id"
          >
            <span v-if="s.id" class="dot"></span>{{ s.name }}
          </button>
        </div>
      </div>

      <p class="tools-meta" id="tools-meta" aria-live="polite">{{ meta }}</p>
      <ul class="tool-grid" id="tool-grid" v-html="gridHtml" @click="onGridClick"></ul>
      <div class="empty" id="tools-empty" :hidden="filtered.length > 0">
        <svg class="od-icon empty-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M8.5 11h5"/></svg>
        <span class="empty-title">没有找到匹配的工具</span>
        <span class="empty-desc" id="empty-desc">{{ search.trim() ? `没有和「${search.trim()}」相关的工具，换个关键词试试，或清空筛选查看全部。` : "这个分类下暂时没有工具。" }}</span>
        <button class="btn btn-ghost" type="button" id="tools-clear" @click="clearAll">清空搜索和筛选</button>
      </div>
    </div>
  </section>
</template>
