<script setup lang="ts">
import type { UniverseSettings } from "~/types/universe";

defineProps<{ settings: UniverseSettings }>();

const header = ref<HTMLElement | null>(null);
const onScroll = () => header.value?.classList.toggle("is-scrolled", window.scrollY > 8);

onMounted(() => {
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
});
onBeforeUnmount(() => window.removeEventListener("scroll", onScroll));

const search = ref("");
const focusSearch = () => {
  document.getElementById("tools")?.scrollIntoView({ behavior: "smooth", block: "start" });
  const el = document.getElementById("tool-search") as HTMLInputElement | null;
  el?.focus({ preventScroll: true });
  el?.select();
};

const year = new Date().getFullYear();
</script>

<template>
  <header ref="header" class="site-header" id="top-bar">
    <div class="wrap od-row" style="--od-gap: 16px">
      <a class="brand" href="#hero" aria-label="CSM Technology 首页">
        <svg class="brand-mark" viewBox="0 0 28 28" aria-hidden="true">
          <rect x="1" y="1" width="26" height="26" rx="7" fill="none" stroke="#2EF2C9" stroke-width="1.5"/>
          <circle cx="9" cy="9" r="2.4" fill="#2EF2C9"/>
          <circle cx="19" cy="14" r="2.4" fill="#E6EDF3"/>
          <circle cx="9" cy="19" r="2.4" fill="#2EF2C9"/>
          <path d="M9 9 L19 14 L9 19" fill="none" stroke="#2EF2C9" stroke-width="1.4"/>
        </svg>
        <span class="brand-name">{{ settings.brandName }}</span>
      </a>
      <nav class="nav od-fill" aria-label="页面导航" style="justify-content:center">
        <a href="#tools" data-nav="tools">星球清单</a>
        <a href="#contact" data-nav="contact">联系我们</a>
      </nav>
      <span class="od-fill" data-mobile-spacer></span>
      <button class="btn btn-ghost btn-sm header-search" type="button" data-focus-search aria-label="搜索工具（快捷键 /）" @click="focusSearch">
        搜索工具 <span class="kbd" aria-hidden="true">/</span>
      </button>
      <a class="btn btn-primary btn-sm" href="#tools">星球清单</a>
    </div>
  </header>
</template>
