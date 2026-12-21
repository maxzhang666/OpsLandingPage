<script setup lang="ts">
import { buildUniverse, mergeSettings, type UniverseData, type RawUniverseResponse } from "~/utils/universe";

const { data: universeResp } = await useFetch<RawUniverseResponse | null>("/api/universe", {
  key: "universe",
});

const universe = computed<UniverseData>(() => {
  const raw = universeResp.value;
  if (!raw) return buildUniverse(null, "fallback", "no data");
  return buildUniverse(raw, "remote");
});

const settings = computed(() => mergeSettings(universeResp.value?.settings));

useHead(() => ({
  title: settings.value.siteTitle,
  meta: [
    { name: "description", content: settings.value.siteDescription },
    { name: "theme-color", content: "#07090C" },
  ],
}));
</script>

<template>
  <div>
    <AppHeader :settings="settings" />
    <main id="main">
      <StarMap :universe="universe" :settings="settings" />
      <ToolsSection :universe="universe" :settings="settings" />
      <CtaBand :settings="settings" />
    </main>
    <AppFooter :settings="settings" />
  </div>
</template>
