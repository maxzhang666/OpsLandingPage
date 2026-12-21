<script setup lang="ts">
import { Copy, Download, LoaderCircle } from "@lucide/vue";
import { toast } from "vue-sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ "update:open": [boolean] }>();

const json = ref("");
const loading = ref(false);
const error = ref("");

const fetchJson = async () => {
  loading.value = true;
  error.value = "";
  json.value = "";
  try {
    const res = await fetch("/api/admin/export");
    if (!res.ok) throw new Error("export failed");
    const data = await res.json();
    json.value = JSON.stringify(data, null, 2);
  } catch (err) {
    error.value = "获取数据失败";
    console.error(err);
  } finally {
    loading.value = false;
  }
};

const copyJson = async () => {
  try {
    window.focus();
    await navigator.clipboard.writeText(json.value);
    toast.success("已复制到剪贴板");
    return;
  } catch {
    // 回退：document 未聚焦或剪贴板 API 不可用时走 execCommand
  }
  const ta = document.createElement("textarea");
  ta.value = json.value;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand("copy");
  ta.remove();
  if (ok) toast.success("已复制到剪贴板");
  else toast.error("复制失败");
};

const downloadJson = () => {
  const blob = new Blob([json.value], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "universe.json";
  a.click();
  URL.revokeObjectURL(url);
  toast.success("已下载 universe.json");
};

watch(
  () => props.open,
  (open) => {
    if (open) fetchJson();
  },
);
</script>

<template>
  <Dialog :open="props.open" @update:open="(v) => emit('update:open', v)">
    <DialogContent class="max-w-2xl">
      <DialogHeader class="text-start">
        <DialogTitle>导出 universe.json</DialogTitle>
      </DialogHeader>

      <div v-if="loading" class="flex items-center justify-center py-12 text-muted-foreground">
        <LoaderCircle class="mr-2 size-5 animate-spin" />
        加载中…
      </div>

      <div v-else-if="error" class="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        {{ error }}
      </div>

      <Textarea
        v-else
        :model-value="json"
        readonly
        class="font-mono text-xs"
        rows="16"
        placeholder="JSON 内容将在此显示"
      />

      <DialogFooter>
        <Button variant="outline" :disabled="loading || !json" @click="copyJson">
          <Copy class="size-4" />
          复制
        </Button>
        <Button :disabled="loading || !json" @click="downloadJson">
          <Download class="size-4" />
          下载
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
