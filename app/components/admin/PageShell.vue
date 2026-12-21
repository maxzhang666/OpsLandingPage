<script setup lang="ts">
import { ExternalLink } from "@lucide/vue";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import AdminSearchPalette from "@/components/admin/SearchPalette.vue";
import AdminThemeSwitch from "@/components/admin/ThemeSwitch.vue";

const props = withDefaults(defineProps<{ title: string; fixed?: boolean }>(), {
  fixed: false,
});
</script>

<template>
  <header class="sticky top-0 z-30 h-16 shrink-0 border-b bg-background">
    <div class="relative flex h-full items-center gap-3 p-4 sm:gap-4">
      <SidebarTrigger variant="outline" class="max-md:scale-125" />
      <Separator orientation="vertical" class="h-6" />
      <AdminSearchPalette />
      <div class="ms-auto flex items-center gap-2">
        <AdminThemeSwitch />
        <Button variant="ghost" size="sm" as-child>
          <a href="/" target="_blank" rel="noopener">
            查看站点
            <ExternalLink class="size-4" />
          </a>
        </Button>
      </div>
    </div>
  </header>

  <div
    :data-layout="props.fixed ? 'fixed' : 'auto'"
    class="@7xl/content:mx-auto @7xl/content:w-full @7xl/content:max-w-7xl flex flex-col gap-4 px-4 py-6"
    :class="props.fixed ? 'min-h-0 flex-1 overflow-hidden' : ''"
  >
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="text-2xl font-bold tracking-tight">{{ title }}</h2>
      <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2">
        <slot name="actions" />
      </div>
    </div>
    <div class="flex flex-col gap-4" :class="props.fixed ? 'min-h-0 flex-1' : ''">
      <slot />
    </div>
  </div>
</template>
