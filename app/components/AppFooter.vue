<script setup lang="ts">
import type { UniverseSettings } from "~/types/universe";

defineProps<{ settings: UniverseSettings }>();
const year = new Date().getFullYear();
</script>

<template>
  <footer class="site-footer">
    <div class="wrap foot">
      <span>© {{ year }} {{ settings.brandName }} · {{ settings.footerText }}</span>
      <span v-if="settings.contactEmail">联系：<a :href="`mailto:${settings.contactEmail}`">{{ settings.contactEmail }}</a></span>
    </div>
  </footer>
</template>
