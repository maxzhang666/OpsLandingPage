<script setup lang="ts">
import { toast } from "vue-sonner";
import { MoreHorizontal, Pencil, Plus, RefreshCw, Trash2, X } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

definePageMeta({ layout: "admin", middleware: "admin-auth" });

interface Sector {
  id: string;
  name: string;
  en: string;
  color: string;
  ord: number;
}

const COLUMNS = [
  { key: "ord", label: "排序" },
  { key: "id", label: "标识" },
  { key: "name", label: "名称" },
  { key: "en", label: "英文" },
  { key: "color", label: "颜色" },
];

const url = useUrlQuery();
const { data: sectors, refresh, pending, error } = await useFetch<Sector[]>("/api/admin/sectors");

const qInput = ref(url.get("q"));
watch(
  () => url.get("q"),
  (v) => {
    qInput.value = v;
  },
);
const commitQuery = () => {
  const next = qInput.value.trim();
  if (next !== url.get("q")) url.set({ q: next || null });
};

const sortKey = computed(() => (url.get("sort") === "name" ? "name" : "ord"));
const sortDir = computed<"asc" | "desc">(() => (url.get("dir") === "desc" ? "desc" : "asc"));
const setSort = (key: string, dir: "asc" | "desc") => url.set({ sort: key, dir });
const sorted = (key: string): "asc" | "desc" | null =>
  key === sortKey.value ? sortDir.value : null;

const hidden = ref<string[]>([]);
const toggleHidden = (key: string) => {
  hidden.value = hidden.value.includes(key)
    ? hidden.value.filter((k) => k !== key)
    : [...hidden.value, key];
};

const rows = computed(() => {
  const needle = url.get("q").trim().toLowerCase();
  const list = (sectors.value ?? []).filter(
    (s) => !needle || [s.id, s.name, s.en].some((v) => v?.toLowerCase().includes(needle)),
  );
  const sign = sortDir.value === "desc" ? -1 : 1;
  const key = sortKey.value;
  return [...list].sort((a, b) =>
    key === "name" ? sign * a.name.localeCompare(b.name, "zh") : sign * (a.ord - b.ord),
  );
});
const dialogOpen = ref(false);
const current = ref<Sector | null>(null);
const openCreate = () => {
  current.value = null;
  dialogOpen.value = true;
};
const openEdit = (row: Sector) => {
  current.value = row;
  dialogOpen.value = true;
};

if (import.meta.client && url.get("new") === "1") {
  openCreate();
  url.set({ new: null });
}

const pendingDelete = ref<Sector | null>(null);
const deleting = ref(false);
const deleteError = ref("");

const onSaved = async () => {
  await refresh();
  toast.success("已保存");
};

const remove = async () => {
  const row = pendingDelete.value;
  if (!row) return;
  deleting.value = true;
  deleteError.value = "";
  try {
    await $fetch(`/api/admin/sectors/${row.id}`, { method: "DELETE" });
    pendingDelete.value = null;
    await refresh();
    toast.success("已删除星区");
  } catch (e: any) {
    deleteError.value = e.data?.data?.message || e.data?.statusMessage || "删除失败";
  } finally {
    deleting.value = false;
  }
};
</script>

<template>
  <AdminPageShell title="星区" fixed>
    <template #actions>
      <Button size="sm" class="h-8" @click="openCreate">
        <Plus class="size-4" />
        新建星区
      </Button>
    </template>

    <div class="flex items-center justify-between gap-2">
      <div class="flex flex-1 flex-wrap items-center gap-2">
        <Input
          v-model="qInput"
          placeholder="筛选名称或标识…"
          class="h-8 w-56"
          aria-label="筛选星区"
          @keydown.enter="commitQuery"
          @blur="commitQuery"
        />
        <Button v-if="url.get('q')" variant="ghost" size="sm" class="h-8 px-2" @click="url.set({ q: null })">
          重置
          <X class="size-4" />
        </Button>
      </div>
      <div class="flex shrink-0 items-center gap-1">
        <Button variant="ghost" size="icon-sm" aria-label="刷新" title="刷新" @click="refresh()">
          <RefreshCw class="size-4" :class="pending ? 'animate-spin' : ''" />
        </Button>
        <AdminColumnsMenu :columns="COLUMNS" :hidden="hidden" @update:hidden="hidden = $event" />
      </div>
    </div>

    <div v-if="error || deleteError" role="alert" class="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
      {{ deleteError || "加载失败" }}
    </div>

    <div class="min-h-0 flex-1 overflow-auto rounded-lg border">
      <Table>
        <TableHeader class="sticky top-0 z-10 bg-muted shadow-[inset_0_-1px_0_var(--border)]">
          <TableRow class="hover:bg-transparent">
            <TableHead v-if="!hidden.includes('ord')" class="h-10 px-3">
              <AdminColumnHeader
                title="排序"
                :sorted="sorted('ord')"
                @sort="(d) => setSort('ord', d)"
                @hide="toggleHidden('ord')"
              />
            </TableHead>
            <TableHead v-if="!hidden.includes('id')" class="h-10">标识</TableHead>
            <TableHead v-if="!hidden.includes('name')" class="h-10">
              <AdminColumnHeader
                title="名称"
                :sorted="sorted('name')"
                @sort="(d) => setSort('name', d)"
                @hide="toggleHidden('name')"
              />
            </TableHead>
            <TableHead v-if="!hidden.includes('en')" class="h-10">英文</TableHead>
            <TableHead v-if="!hidden.includes('color')" class="h-10">颜色</TableHead>
            <TableHead class="h-10 w-12 px-3 text-end">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="s in rows" :key="s.id">
            <TableCell v-if="!hidden.includes('ord')" class="px-3 tabular-nums">{{ s.ord }}</TableCell>
            <TableCell v-if="!hidden.includes('id')" class="font-mono text-xs text-muted-foreground">{{ s.id }}</TableCell>
            <TableCell v-if="!hidden.includes('name')" class="font-medium">{{ s.name }}</TableCell>
            <TableCell v-if="!hidden.includes('en')" class="text-muted-foreground">{{ s.en }}</TableCell>
            <TableCell v-if="!hidden.includes('color')">
              <span class="inline-flex items-center gap-2 font-mono text-xs">
                <span class="size-3 rounded-sm border" :style="{ background: s.color }" />
                {{ s.color }}
              </span>
            </TableCell>
            <TableCell class="px-3 text-end">
              <DropdownMenu :modal="false">
                <DropdownMenuTrigger as-child>
                  <Button variant="ghost" size="icon-sm" aria-label="行操作">
                    <MoreHorizontal class="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" class="w-36">
                  <DropdownMenuItem @click="openEdit(s)">
                    <Pencil class="size-4" />
                    编辑
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem class="text-destructive focus:text-destructive" @click="pendingDelete = s">
                    <Trash2 class="size-4" />
                    删除
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>
          <TableRow v-if="pending">
            <TableCell :colspan="COLUMNS.length + 1 - hidden.length" class="h-24 text-center text-muted-foreground">
              加载中…
            </TableCell>
          </TableRow>
          <TableRow v-else-if="!rows.length">
            <TableCell :colspan="COLUMNS.length + 1 - hidden.length" class="h-24 text-center text-muted-foreground">
              {{ url.get("q") ? "无匹配星区" : "暂无星区" }}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <AdminSectorDialog v-model:open="dialogOpen" :record="current" @saved="onSaved" />
    <AdminConfirmDialog
      :open="!!pendingDelete"
      :title="`删除星区「${pendingDelete?.name ?? ''}」`"
      description="该星区下的星球不会删除，但会失去所属星区。"
      confirm-text="删除"
      destructive
      :loading="deleting"
      @update:open="(v) => !v && (pendingDelete = null)"
      @confirm="remove"
    />
  </AdminPageShell>
</template>
