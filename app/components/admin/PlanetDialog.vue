<script setup lang="ts">
import { reactive, ref, watch } from "vue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface Planet {
  id: string;
  name: string;
  desc: string;
  url: string;
  sectorId: string;
  icon: string;
  status: "online" | "maintenance";
  sample: boolean;
  appearance: {
    type: "gas" | "rocky" | null;
    size: "s" | "m" | "l" | null;
    ring: boolean | null;
  };
}

const ICONS = ["dot", "doc", "book", "code", "mic", "check", "pulse", "chart", "file", "arrow"] as const;

const props = defineProps<{
  open: boolean;
  record: Planet | null;
  sectors: { id: string; name: string }[];
}>();

const emit = defineEmits<{
  "update:open": [boolean];
  saved: [];
}>();

const form = reactive({
  id: "",
  name: "",
  desc: "",
  url: "",
  sectorId: "",
  icon: "dot",
  status: "online" as "online" | "maintenance",
  sample: false,
  appType: "auto",
  appSize: "auto",
  appRing: "auto",
});
const errors = reactive<Record<string, string>>({});
const formError = ref("");
const saving = ref(false);
const isEdit = computed(() => !!props.record);

const reset = () => {
  Object.keys(errors).forEach((k) => delete errors[k]);
  formError.value = "";
  const r = props.record;
  Object.assign(
    form,
    r
      ? {
          id: r.id,
          name: r.name,
          desc: r.desc,
          url: r.url,
          sectorId: r.sectorId,
          icon: ICONS.includes(r.icon as (typeof ICONS)[number]) ? r.icon : "dot",
          status: r.status,
          sample: r.sample,
          appType: r.appearance.type ?? "auto",
          appSize: r.appearance.size ?? "auto",
          appRing: r.appearance.ring === null ? "auto" : r.appearance.ring ? "yes" : "no",
        }
      : {
          id: "",
          name: "",
          desc: "",
          url: "",
          sectorId: props.sectors[0]?.id ?? "",
          icon: "dot",
          status: "online",
          sample: false,
          appType: "auto",
          appSize: "auto",
          appRing: "auto",
        },
  );
};

watch(
  () => props.open,
  (open) => {
    if (open) reset();
  },
  { immediate: true },
);

const validate = () => {
  Object.keys(errors).forEach((k) => delete errors[k]);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(form.id)) errors.id = "仅限小写字母、数字与连字符";
  if (!form.name.trim()) errors.name = "必填";
  if (!form.sectorId) errors.sectorId = "必选";
  if (form.desc.length > 160) errors.desc = `超出 ${form.desc.length - 160} 字符`;
  if (form.url.trim() && !/^https?:\/\/\S+$/.test(form.url.trim())) errors.url = "须以 http:// 或 https:// 开头";
  return Object.keys(errors).length === 0;
};

const save = async () => {
  formError.value = "";
  if (!validate()) return;
  saving.value = true;
  try {
    const body = {
      name: form.name.trim(),
      desc: form.desc.trim(),
      url: form.url.trim(),
      sectorId: form.sectorId,
      icon: form.icon,
      status: form.status,
      sample: form.sample,
      appearance: {
        type: form.appType === "auto" ? null : form.appType,
        size: form.appSize === "auto" ? null : form.appSize,
        ring: form.appRing === "auto" ? null : form.appRing === "yes",
      },
    };
    if (isEdit.value) {
      await $fetch(`/api/admin/planets/${props.record!.id}`, { method: "PUT", body });
    } else {
      await $fetch("/api/admin/planets", { method: "POST", body: { ...body, id: form.id.trim() } });
    }
    emit("saved");
    emit("update:open", false);
  } catch (e: any) {
    formError.value = e.data?.data?.message || e.data?.statusMessage || "保存失败";
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <Dialog :open="props.open" @update:open="(v) => emit('update:open', v)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader class="text-start">
        <DialogTitle>{{ isEdit ? "编辑星球" : "新建星球" }}</DialogTitle>
      </DialogHeader>
      <form id="planet-form" class="grid max-h-[65vh] gap-6 overflow-y-auto px-1.5 py-1" :noValidate="true" @submit.prevent="save">
        <fieldset class="grid gap-4">
          <legend class="mb-2 text-sm font-medium">基本信息</legend>
          <div class="grid gap-2">
            <Label for="planet-id">标识</Label>
            <Input
              id="planet-id"
              v-model="form.id"
              :disabled="isEdit || saving"
              autocomplete="off"
              :aria-invalid="!!errors.id"
              :aria-describedby="errors.id ? 'planet-id-error' : undefined"
            />
            <p v-if="errors.id" id="planet-id-error" class="text-sm text-destructive">{{ errors.id }}</p>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div class="grid gap-2">
              <Label for="planet-name">名称</Label>
              <Input
                id="planet-name"
                v-model="form.name"
                :disabled="saving"
                autocomplete="off"
                :aria-invalid="!!errors.name"
                :aria-describedby="errors.name ? 'planet-name-error' : undefined"
              />
              <p v-if="errors.name" id="planet-name-error" class="text-sm text-destructive">{{ errors.name }}</p>
            </div>
            <div class="grid gap-2">
              <Label for="planet-sector">星区</Label>
              <Select v-model="form.sectorId" :disabled="saving">
                <SelectTrigger id="planet-sector" class="w-full" :aria-invalid="!!errors.sectorId">
                  <SelectValue placeholder="选择星区" />
                </SelectTrigger>
                <SelectContent position="popper" align="start">
                  <SelectItem v-for="s in props.sectors" :key="s.id" :value="s.id">{{ s.name }}</SelectItem>
                </SelectContent>
              </Select>
              <p v-if="errors.sectorId" class="text-sm text-destructive">{{ errors.sectorId }}</p>
            </div>
          </div>
          <div class="grid gap-2">
            <Label for="planet-desc">描述</Label>
            <Textarea
              id="planet-desc"
              v-model="form.desc"
              rows="2"
              :disabled="saving"
              :aria-invalid="!!errors.desc"
              :aria-describedby="errors.desc ? 'planet-desc-error' : undefined"
            />
            <p v-if="errors.desc" id="planet-desc-error" class="text-sm text-destructive">{{ errors.desc }}</p>
          </div>
          <div class="grid gap-2">
            <Label for="planet-url">链接</Label>
            <Input
              id="planet-url"
              v-model="form.url"
              :disabled="saving"
              autocomplete="off"
              inputmode="url"
              :aria-invalid="!!errors.url"
              :aria-describedby="errors.url ? 'planet-url-error' : undefined"
            />
            <p v-if="errors.url" id="planet-url-error" class="text-sm text-destructive">{{ errors.url }}</p>
          </div>
        </fieldset>

        <Separator />

        <fieldset class="grid gap-4">
          <legend class="mb-2 text-sm font-medium">外观与状态</legend>
          <div class="grid grid-cols-2 gap-4">
            <div class="grid gap-2">
              <Label for="planet-icon">图标</Label>
              <Select v-model="form.icon" :disabled="saving">
                <SelectTrigger id="planet-icon" class="w-full"><SelectValue /></SelectTrigger>
                <SelectContent position="popper" align="start">
                  <SelectItem v-for="i in ICONS" :key="i" :value="i">{{ i }}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div class="grid gap-2">
              <Label for="planet-status">状态</Label>
              <Select v-model="form.status" :disabled="saving">
                <SelectTrigger id="planet-status" class="w-full"><SelectValue /></SelectTrigger>
                <SelectContent position="popper" align="start">
                  <SelectItem value="online">在线</SelectItem>
                  <SelectItem value="maintenance">维护中</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div class="grid grid-cols-3 gap-4">
            <div class="grid gap-2">
              <Label for="planet-app-type">类型</Label>
              <Select v-model="form.appType" :disabled="saving">
                <SelectTrigger id="planet-app-type" class="w-full"><SelectValue /></SelectTrigger>
                <SelectContent position="popper" align="start">
                  <SelectItem value="auto">自动</SelectItem>
                  <SelectItem value="gas">气态</SelectItem>
                  <SelectItem value="rocky">岩石</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div class="grid gap-2">
              <Label for="planet-app-size">尺寸</Label>
              <Select v-model="form.appSize" :disabled="saving">
                <SelectTrigger id="planet-app-size" class="w-full"><SelectValue /></SelectTrigger>
                <SelectContent position="popper" align="start">
                  <SelectItem value="auto">自动</SelectItem>
                  <SelectItem value="s">小</SelectItem>
                  <SelectItem value="m">中</SelectItem>
                  <SelectItem value="l">大</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div class="grid gap-2">
              <Label for="planet-app-ring">行星环</Label>
              <Select v-model="form.appRing" :disabled="saving">
                <SelectTrigger id="planet-app-ring" class="w-full"><SelectValue /></SelectTrigger>
                <SelectContent position="popper" align="start">
                  <SelectItem value="auto">自动</SelectItem>
                  <SelectItem value="yes">有</SelectItem>
                  <SelectItem value="no">无</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <label class="flex items-center gap-2 text-sm">
            <Checkbox
              :model-value="form.sample"
              :disabled="saving"
              @update:model-value="(v) => (form.sample = v === true)"
            />
            示例数据
          </label>
        </fieldset>
        <p v-if="formError" role="alert" class="text-sm text-destructive">{{ formError }}</p>
      </form>
      <DialogFooter>
        <Button variant="outline" :disabled="saving" @click="emit('update:open', false)">取消</Button>
        <Button type="submit" form="planet-form" :disabled="saving">保存</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
