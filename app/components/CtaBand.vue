<script setup lang="ts">
import type { UniverseSettings } from "~/types/universe";

defineProps<{ settings: UniverseSettings }>();
</script>

<template>
  <section class="cta-band" id="contact" aria-labelledby="cta-title">
    <div class="wrap cta-inner reveal is-in">
      <div>
        <h2 id="cta-title">{{ settings.ctaTitle }}</h2>
        <p>{{ settings.ctaDesc }}</p>
      </div>
      <a
        v-if="settings.contactEmail"
        class="btn btn-primary"
        :href="`mailto:${settings.contactEmail}?subject=${encodeURIComponent(settings.ctaEmailSubject)}`"
      >提交需求</a>
    </div>
  </section>
</template>
