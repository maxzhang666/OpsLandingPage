<script setup lang="ts">
import { Toaster } from "vue-sonner";
import "vue-sonner/style.css";

const route = useRoute();
const { theme } = useAdminTheme();
const isAdmin = computed(() => route.path.startsWith("/admin"));

useHead({
  htmlAttrs: {
    class: computed(() =>
      isAdmin.value ? ["console", theme.value === "dark" ? "dark" : ""] : undefined,
    ),
  },
});
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <Toaster position="top-center" :theme="isAdmin ? theme : 'dark'" rich-colors />
</template>
