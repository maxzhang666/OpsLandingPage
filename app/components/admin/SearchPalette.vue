<script setup lang="ts">
import { ref } from "vue";
import { useEventListener } from "@vueuse/core";
import { Search } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";

const router = useRouter();
const open = ref(false);

const pages = [
  { label: "概览", to: "/admin" },
  { label: "星区", to: "/admin/sectors" },
  { label: "星球", to: "/admin/planets" },
  { label: "站点设置", to: "/admin/settings" },
];

const actions = [
  { label: "新建星区", to: "/admin/sectors?new=1" },
  { label: "新建星球", to: "/admin/planets?new=1" },
];

useEventListener(document, "keydown", (event: KeyboardEvent) => {
  if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    open.value = !open.value;
  }
});

const go = (to: string) => {
  open.value = false;
  router.push(to);
};
</script>

<template>
  <Button
    variant="outline"
    size="sm"
    class="h-8 w-56 justify-start gap-2 text-muted-foreground max-sm:hidden"
    @click="open = true"
  >
    <Search class="size-4" />
    <span>搜索</span>
    <kbd
      class="ms-auto pointer-events-none inline-flex h-5 select-none items-center rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground"
      >⌘K</kbd
    >
  </Button>
  <Button variant="ghost" size="icon-sm" class="sm:hidden" aria-label="搜索" @click="open = true">
    <Search class="size-4" />
  </Button>

  <CommandDialog v-model:open="open" title="搜索" description="搜索页面与操作">
    <CommandInput placeholder="搜索页面或操作…" />
    <CommandList>
      <CommandEmpty>无匹配项</CommandEmpty>
      <CommandGroup heading="页面">
        <CommandItem v-for="p in pages" :key="p.to" :value="p.label" @select="go(p.to)">
          {{ p.label }}
        </CommandItem>
      </CommandGroup>
      <CommandSeparator />
      <CommandGroup heading="操作">
        <CommandItem v-for="a in actions" :key="a.to" :value="a.label" @select="go(a.to)">
          {{ a.label }}
        </CommandItem>
      </CommandGroup>
    </CommandList>
  </CommandDialog>
</template>
