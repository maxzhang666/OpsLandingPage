<script setup lang="ts">
import { SlidersHorizontal } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const props = defineProps<{
  columns: { key: string; label: string }[];
  hidden: string[];
}>();

const emit = defineEmits<{
  "update:hidden": [string[]];
}>();

const toggle = (key: string) => {
  const next = props.hidden.includes(key)
    ? props.hidden.filter((k) => k !== key)
    : [...props.hidden, key];
  emit("update:hidden", next);
};
</script>

<template>
  <DropdownMenu :modal="false">
    <DropdownMenuTrigger as-child>
      <Button variant="ghost" size="icon-sm" aria-label="显示列" title="显示列">
        <SlidersHorizontal class="size-4" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" class="w-40">
      <DropdownMenuLabel>显示列</DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuCheckboxItem
        v-for="c in props.columns"
        :key="c.key"
        :model-value="!props.hidden.includes(c.key)"
        @update:model-value="toggle(c.key)"
      >
        {{ c.label }}
      </DropdownMenuCheckboxItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
