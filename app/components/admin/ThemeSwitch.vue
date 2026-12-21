<script setup lang="ts">
import { Moon, Sun } from "@lucide/vue";
import { Button } from "@/components/ui/button";

const { theme, toggleTheme } = useAdminTheme();
</script>

<template>
  <Button
    variant="ghost"
    size="icon-sm"
    :aria-label="theme === 'dark' ? '切换到浅色主题' : '切换到深色主题'"
    :title="theme === 'dark' ? '浅色' : '深色'"
    @click="toggleTheme"
  >
    <Sun v-if="theme === 'dark'" class="size-4" />
    <Moon v-else class="size-4" />
  </Button>
</template>
