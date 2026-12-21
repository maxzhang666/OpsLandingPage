<script setup lang="ts">
import { Check, PlusCircle } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type FacetOption = { label: string; value: string };

const props = defineProps<{
  title: string;
  options: FacetOption[];
  selected: string[];
}>();

const emit = defineEmits<{
  "update:selected": [string[]];
}>();

const open = ref(false);

const toggle = (value: string) => {
  const next = props.selected.includes(value)
    ? props.selected.filter((v) => v !== value)
    : [...props.selected, value];
  emit("update:selected", next);
};

const clear = () => emit("update:selected", []);
</script>

<template>
  <Popover v-model:open="open">
    <PopoverTrigger as-child>
      <Button variant="outline" size="sm" class="h-8 border-dashed">
        <PlusCircle class="size-4" />
        {{ props.title }}
        <template v-if="props.selected.length > 0">
          <Separator orientation="vertical" class="mx-0.5 h-4" />
          <Badge variant="secondary" class="rounded-sm px-1 font-normal lg:hidden">
            {{ props.selected.length }}
          </Badge>
          <div class="hidden gap-1 lg:flex">
            <Badge
              v-if="props.selected.length > 2"
              variant="secondary"
              class="rounded-sm px-1 font-normal"
            >
              {{ props.selected.length }} 项
            </Badge>
            <template v-else>
              <Badge
                v-for="value in props.selected"
                :key="value"
                variant="secondary"
                class="rounded-sm px-1 font-normal"
              >
                {{ props.options.find((o) => o.value === value)?.label ?? value }}
              </Badge>
            </template>
          </div>
        </template>
      </Button>
    </PopoverTrigger>
    <PopoverContent class="w-[220px] p-0" align="start">
      <Command>
        <CommandInput placeholder="搜索…" />
        <CommandList>
          <CommandGroup>
            <CommandItem
              v-for="option in props.options"
              :key="option.value"
              :value="option.label"
              @select="toggle(option.value)"
            >
              <div
                class="border-primary flex size-4 items-center justify-center rounded-sm border"
                :class="
                  props.selected.includes(option.value)
                    ? 'bg-primary text-primary-foreground'
                    : 'opacity-50'
                "
              >
                <Check v-if="props.selected.includes(option.value)" class="size-3" />
              </div>
              <span>{{ option.label }}</span>
            </CommandItem>
          </CommandGroup>
          <template v-if="props.selected.length > 0">
            <CommandSeparator />
            <CommandGroup>
              <CommandItem :value="`clear-${props.title}`" class="justify-center text-center" @select="clear">
                清除筛选
              </CommandItem>
            </CommandGroup>
          </template>
        </CommandList>
      </Command>
    </PopoverContent>
  </Popover>
</template>
