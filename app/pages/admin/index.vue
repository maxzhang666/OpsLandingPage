<script setup lang="ts">
import { ArrowUpRight, Download } from "@lucide/vue";
import { toast } from "vue-sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

definePageMeta({ layout: "admin", middleware: "admin-auth" });

interface Planet {
  id: string;
  status: "online" | "maintenance";
}

const { data: sectors } = await useFetch<{ id: string }[]>("/api/admin/sectors");
const { data: planets } = await useFetch<Planet[]>("/api/admin/planets");

const exporting = ref(false);

const exportUniverse = async () => {
  exporting.value = true;
  try {
    const res = await fetch("/api/admin/export");
    if (!res.ok) throw new Error("export failed");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "universe.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("已导出 universe.json");
  } catch {
    toast.error("导出失败");
  } finally {
    exporting.value = false;
  }
};

const stats = computed(() => {
  const list = planets.value ?? [];
  return [
    { label: "星区", value: sectors.value?.length ?? 0, to: "/admin/sectors" },
    { label: "星球", value: list.length, to: "/admin/planets" },
    { label: "维护中", value: list.filter((p) => p.status === "maintenance").length, to: "/admin/planets" },
  ];
});
</script>

<template>
  <AdminPageShell title="概览">
    <template #actions>
      <Button size="sm" class="h-8" as-child>
        <NuxtLink to="/admin/planets?new=1">新建星球</NuxtLink>
      </Button>
      <Button variant="outline" size="sm" class="h-8" as-child>
        <NuxtLink to="/admin/sectors?new=1">新建星区</NuxtLink>
      </Button>
      <Button variant="outline" size="sm" class="h-8" :disabled="exporting" @click="exportUniverse">
        <Download class="size-4" />
        {{ exporting ? "导出中…" : "导出 universe.json" }}
      </Button>
    </template>

    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Card v-for="s in stats" :key="s.label" class="gap-2 py-5">
        <CardHeader class="px-5">
          <CardTitle class="text-sm font-medium text-muted-foreground">{{ s.label }}</CardTitle>
        </CardHeader>
        <CardContent class="flex items-end justify-between px-5">
          <span class="text-3xl font-semibold tabular-nums">{{ s.value }}</span>
          <Button variant="ghost" size="icon-sm" as-child :aria-label="`查看${s.label}`">
            <NuxtLink :to="s.to"><ArrowUpRight class="size-4" /></NuxtLink>
          </Button>
        </CardContent>
      </Card>
    </div>

    <div class="flex flex-wrap gap-2">
      <Button variant="outline" size="sm" as-child>
        <NuxtLink to="/admin/sectors">星区</NuxtLink>
      </Button>
      <Button variant="outline" size="sm" as-child>
        <NuxtLink to="/admin/planets">星球</NuxtLink>
      </Button>
      <Button variant="outline" size="sm" as-child>
        <NuxtLink to="/admin/settings">站点设置</NuxtLink>
      </Button>
    </div>
  </AdminPageShell>
</template>
