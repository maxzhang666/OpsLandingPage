<script setup lang="ts">
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import AppSidebar from "@/components/admin/AppSidebar.vue";
</script>

<template>
  <SidebarProvider>
    <AppSidebar />
    <SidebarInset
      class="@container/content has-data-[layout=fixed]:h-svh has-data-[layout=fixed]:overflow-hidden"
    >
      <slot />
    </SidebarInset>
  </SidebarProvider>
</template>
