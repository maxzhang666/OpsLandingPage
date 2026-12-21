<script setup lang="ts">
import { ArrowDown, ArrowUp, ChevronsUpDown, EyeOff } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const props = defineProps<{
  title: string;
  sorted?: "asc" | "desc" | null;
  hideable?: boolean;
}>();

const emit = defineEmits<{
  sort: [dir: "asc" | "desc"];
  hide: [];
}>();
</script>

<template>
  <DropdownMenu :modal="false">
    <DropdownMenuTrigger as-child>
      <Button
        variant="ghost"
        size="sm"
        class="h-8 px-2 data-[state=open]:bg-accent"
      >
        <span>{{ props.title }}</span>
        <ArrowUp v-if="props.sorted === 'asc'" class="ms-2 size-4" />
        <ArrowDown v-else-if="props.sorted === 'desc'" class="ms-2 size-4" />
        <ChevronsUpDown v-else class="ms-2 size-4 opacity-50" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start">
      <DropdownMenuItem @select="emit('sort', 'asc')">
        <ArrowUp class="size-3.5 text-muted-foreground/70" />
        升序
      </DropdownMenuItem>
      <DropdownMenuItem @select="emit('sort', 'desc')">
        <ArrowDown class="size-3.5 text-muted-foreground/70" />
        降序
      </DropdownMenuItem>
      <template v-if="props.hideable !== false">
        <DropdownMenuSeparator />
        <DropdownMenuItem @select="emit('hide')">
          <EyeOff class="size-3.5 text-muted-foreground/70" />
          隐藏
        </DropdownMenuItem>
      </template>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
