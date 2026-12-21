<script setup lang="ts">
import { toast } from "vue-sonner";
import { Plus, RefreshCw, X } from "@lucide/vue";
import { MoreHorizontal, Pencil, Trash2 } from "@lucide/vue";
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
}
interface Planet {
  id: string;
  name: string;
  desc: string;
  url: string;
  sectorId: string;
  icon: string;
  status: "online" | "maintenance";
  sample: boolean;
  appearance: { type: "gas" | "rocky" | null; size: "s" | "m" | "l" | null; ring: boolean | null };
}

const COLUMNS = [
  { key: "name", label: "名称" },
  { key: "sector", label: "星区" },
  { key: "status", label: "状态" },
  { key: "sample", label: "示例" },
  { key: "url", label: "链接" },
];

const url = useUrlQuery();
const { data: planets, refresh, pending, error } = await useFetch<Planet[]>("/api/admin/planets");
const { data: sectors } = await useFetch<Sector[]>("/api/admin/sectors");

const sectorOptions = computed(() => (sectors.value ?? []).map((s) => ({ label: s.name, value: s.id })));
const statusOptions = [
  { label: "在线", value: "online" },
  { label: "维护中", value: "maintenance" },
];
const sectorName = (id: string) => sectors.value?.find((s) => s.id === id)?.name ?? id;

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

const sortDir = computed<"asc" | "desc">(() => (url.get("dir") === "desc" ? "desc" : "asc"));
const sortedBy = computed(() => (url.get("sort") === "name" ? "name" : "name"));
const setSort = (dir: "asc" | "desc") => url.set({ sort: "name", dir });

const hidden = ref<string[]>([]);
const toggleHidden = (key: string) => {
  hidden.value = hidden.value.includes(key)
    ? hidden.value.filter((k) => k !== key)
    : [...hidden.value, key];
};

const rows = computed(() => {
  const needle = url.get("q").trim().toLowerCase();
  const sectorFilter = url.getList("sector");
  const statusFilter = url.getList("status");
  const list = (planets.value ?? []).filter((p) => {
    if (needle && ![p.id, p.name, p.url].some((v) => v?.toLowerCase().includes(needle))) return false;
    if (sectorFilter.length && !sectorFilter.includes(p.sectorId)) return false;
    if (statusFilter.length && !statusFilter.includes(p.status)) return false;
    return true;
  });
  const sign = sortDir.value === "desc" ? -1 : 1;
  return [...list].sort((a, b) => sign * a.name.localeCompare(b.name, "zh"));
});
const isFiltered = computed(
  () => !!url.get("q") || url.getList("sector").length > 0 || url.getList("status").length > 0,
);
const resetFilters = () => url.set({ q: null, sector: null, status: null });

const dialogOpen = ref(false);
const current = ref<Planet | null>(null);
const openCreate = () => {
  current.value = null;
  dialogOpen.value = true;
};
const openEdit = (row: Planet) => {
  current.value = row;
  dialogOpen.value = true;
};

if (import.meta.client && url.get("new") === "1") {
  openCreate();
  url.set({ new: null });
}

const pendingDelete = ref<Planet | null>(null);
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
    await $fetch(`/api/admin/planets/${row.id}`, { method: "DELETE" });
    pendingDelete.value = null;
    await refresh();
    toast.success("已删除星球");
  } catch (e: any) {
    deleteError.value = e.data?.data?.message || e.data?.statusMessage || "删除失败";
  } finally {
    deleting.value = false;
  }
};
</script>

<template>
  <AdminPageShell title="星球" fixed>
    <template #actions>
      <Button size="sm" class="h-8" :disabled="!sectors?.length" @click="openCreate">
        <Plus class="size-4" />
        新建星球
      </Button>
    </template>

    <div class="flex items-center justify-between gap-2">
      <div class="flex flex-1 flex-wrap items-center gap-2">
        <Input
          v-model="qInput"
          placeholder="筛选名称或链接…"
          class="h-8 w-56"
          aria-label="筛选星球"
          @keydown.enter="commitQuery"
          @blur="commitQuery"
        />
        <AdminFacetedFilter
          title="星区"
          :options="sectorOptions"
          :selected="url.getList('sector')"
          @update:selected="(v) => url.set({ sector: v })"
        />
        <AdminFacetedFilter
          title="状态"
          :options="statusOptions"
          :selected="url.getList('status')"
          @update:selected="(v) => url.set({ status: v })"
        />
        <Button v-if="isFiltered" variant="ghost" size="sm" class="h-8 px-2" @click="resetFilters">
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
            <TableHead v-if="!hidden.includes('name')" class="h-10">
              <AdminColumnHeader
                title="名称"
                :sorted="sortDir"
                @sort="setSort"
                @hide="toggleHidden('name')"
              />
            </TableHead>
            <TableHead v-if="!hidden.includes('sector')" class="h-10">星区</TableHead>
            <TableHead v-if="!hidden.includes('status')" class="h-10">状态</TableHead>
            <TableHead v-if="!hidden.includes('sample')" class="h-10">示例</TableHead>
            <TableHead v-if="!hidden.includes('url')" class="h-10">链接</TableHead>
            <TableHead class="h-10 w-12 px-3 text-end">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="p in rows" :key="p.id">
            <TableCell v-if="!hidden.includes('name')">
              <div class="font-medium">{{ p.name }}</div>
              <div v-if="p.desc" class="line-clamp-1 text-xs text-muted-foreground">{{ p.desc }}</div>
            </TableCell>
            <TableCell v-if="!hidden.includes('sector')">{{ sectorName(p.sectorId) }}</TableCell>
            <TableCell v-if="!hidden.includes('status')">
              <Badge :variant="p.status === 'online' ? 'default' : 'secondary'">
                {{ p.status === "online" ? "在线" : "维护中" }}
              </Badge>
            </TableCell>
            <TableCell v-if="!hidden.includes('sample')" class="text-muted-foreground">
              {{ p.sample ? "是" : "—" }}
            </TableCell>
            <TableCell v-if="!hidden.includes('url')" class="max-w-64 truncate font-mono text-xs text-muted-foreground">
              {{ p.url || "—" }}
            </TableCell>
            <TableCell class="px-3 text-end">
              <DropdownMenu :modal="false">
                <DropdownMenuTrigger as-child>
                  <Button variant="ghost" size="icon-sm" aria-label="行操作">
                    <MoreHorizontal class="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" class="w-36">
                  <DropdownMenuItem @click="openEdit(p)">
                    <Pencil class="size-4" />
                    编辑
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem class="text-destructive focus:text-destructive" @click="pendingDelete = p">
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
              {{ isFiltered ? "无匹配星球" : "暂无星球" }}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <AdminPlanetDialog
      v-model:open="dialogOpen"
      :record="current"
      :sectors="sectors ?? []"
      @saved="onSaved"
    />
    <AdminConfirmDialog
      :open="!!pendingDelete"
      :title="`删除星球「${pendingDelete?.name ?? ''}」`"
      description="从星图中移除，站点立即不再显示。"
      confirm-text="删除"
      destructive
      :loading="deleting"
      @update:open="(v) => !v && (pendingDelete = null)"
      @confirm="remove"
    />
  </AdminPageShell>
</template>
