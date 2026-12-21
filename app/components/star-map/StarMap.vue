<script setup lang="ts">
import { initStarMap, type StarMapHandle } from "./starmap";
import type { UniverseData, UniverseSettings } from "~/types/universe";

const props = defineProps<{ universe: UniverseData; settings: UniverseSettings }>();
const emit = defineEmits<{ locate: [id: string] }>();

const heroTitleHtml = computed(() =>
  props.settings.heroTitle
    .replace(/<hl>/g, '<br><span class="hl">')
    .replace(/<\/hl>/g, "</span>"),
);
const heroSub = computed(() => props.settings.heroSub);
const heroCountHtml = computed(() => {
  const planets = props.universe.planets;
  const sectors = props.universe.sectors;
  const online = planets.filter((p) => p.status === "online").length;
  return `已收录 <b>${planets.length}</b> 颗星球 · <b>${sectors.length}</b> 个星区 · <b>${online}</b> 颗在线`;
});

const canvas = ref<HTMLCanvasElement | null>(null);
const hero = ref<HTMLElement | null>(null);
const card = ref<HTMLElement | null>(null);
const live = ref<HTMLElement | null>(null);
const pcGo = ref<HTMLAnchorElement | null>(null);
const pcNote = ref<HTMLElement | null>(null);
const labelsRoot = ref<HTMLElement | null>(null);
const legend = ref<HTMLElement | null>(null);

let handle: StarMapHandle | null = null;
const reduceMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const esc = (s: unknown) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

onMounted(() => {
  if (!canvas.value || !hero.value || !card.value || !live.value || !pcGo.value || !pcNote.value || !labelsRoot.value || !legend.value) return;
  handle = initStarMap({
    universe: props.universe,
    reduceMotion,
    canvas: canvas.value,
    hero: hero.value,
    card: card.value,
    live: live.value,
    pcGo: pcGo.value,
    pcNote: pcNote.value,
    labelsRoot: labelsRoot.value,
    legend: legend.value,
    esc,
  });
});

onBeforeUnmount(() => handle?.dispose());

defineExpose({
  locate: (id: string) => handle?.locate(id),
});
</script>

<template>
  <section ref="hero" class="hero" id="hero" aria-labelledby="hero-title">
    <canvas
      ref="canvas"
      class="star-canvas"
      id="star-canvas"
      tabindex="0"
      aria-label="CSM 星图：每颗星球是一个工具。左右方向键切换星球，回车降落查看详情，Esc 返回星图。"
    ></canvas>
    <div ref="labelsRoot" class="map-labels" id="map-labels" aria-hidden="true"></div>
    <div class="hero-veil" aria-hidden="true"></div>
    <div class="wrap hero-layer">
      <div class="hero-copy">
        <span class="eyebrow">CSM Technology · AI Universe</span>
        <h1 id="hero-title" v-html="heroTitleHtml"></h1>
        <p class="hero-sub">{{ heroSub }}</p>
        <div class="hero-cta od-cluster">
          <a class="btn btn-primary" href="#tools">跃迁到星球清单</a>
        </div>
        <p class="hero-count" id="hero-count" v-html="heroCountHtml"></p>
        <p class="map-fallback" id="map-fallback" hidden>当前浏览器无法显示 3D 星图，请直接使用下方的<a href="#tools">星球清单</a>。</p>
      </div>
      <div class="hero-hud">
        <ul ref="legend" class="legend od-cluster" id="map-legend" aria-label="星区图例"></ul>
        <p class="map-hint"><span class="hint-desk">左右拖动旋转 · 点击星球降落 · 点击恒星回到全景 · ← → 切换</span><span class="hint-touch">左右拖动旋转 · 点击星球降落</span></p>
      </div>
    </div>

    <aside ref="card" class="planet-card" id="planet-card" aria-labelledby="pc-name" hidden>
      <div class="pc-head">
        <span class="pc-sector" id="pc-sector"></span>
        <button class="ctrl-btn pc-close" id="pc-close" type="button" aria-label="返回星图">
          <svg class="od-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
        </button>
      </div>
      <span class="pc-kicker">已降落 · LANDED</span>
      <h3 class="pc-name" id="pc-name"></h3>
      <p class="pc-desc" id="pc-desc"></p>
      <div class="pc-meta od-cluster">
        <span class="pc-status" id="pc-status"></span>
        <span class="tool-sample" id="pc-sample">示例</span>
      </div>
      <p ref="pcNote" class="pc-note" id="pc-note" role="status" hidden></p>
      <div class="pc-actions od-cluster">
        <a ref="pcGo" class="btn btn-primary" id="pc-go" href="#tools">前往 ↗</a>
        <button class="btn btn-ghost btn-sm" id="pc-prev" type="button">上一颗</button>
        <button class="btn btn-ghost btn-sm" id="pc-next" type="button">下一颗</button>
      </div>
    </aside>
    <p ref="live" class="sr-only" id="map-live" aria-live="polite"></p>
  </section>
</template>
