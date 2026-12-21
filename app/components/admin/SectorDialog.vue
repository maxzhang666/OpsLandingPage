<script setup lang="ts">
import { reactive, ref, watch } from "vue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Sector {
  id: string;
  name: string;
  en: string;
  color: string;
  ord: number;
}

const props = defineProps<{
  open: boolean;
  record: Sector | null;
}>();

const emit = defineEmits<{
  "update:open": [boolean];
  saved: [];
}>();

const form = reactive<Sector>({ id: "", name: "", en: "", color: "#2EF2C9", ord: 0 });
const errors = reactive<Record<string, string>>({});
const formError = ref("");
const saving = ref(false);
const isEdit = computed(() => !!props.record);
const pickerColor = computed(() =>
  /^#[0-9a-fA-F]{6}$/.test(form.color.trim()) ? form.color.trim().toLowerCase() : "#2ef2c9",
);
const onPick = (e: Event) => {
  form.color = (e.target as HTMLInputElement).value.toUpperCase();
};

const reset = () => {
  Object.keys(errors).forEach((k) => delete errors[k]);
  formError.value = "";
  const r = props.record;
  Object.assign(form, r ? { ...r } : { id: "", name: "", en: "", color: "#2EF2C9", ord: 0 });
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
  if (!/^[a-z0-9-]+$/.test(form.id)) errors.id = "仅限小写字母、数字与连字符";
  if (!form.name.trim()) errors.name = "必填";
  if (!/^#[0-9a-fA-F]{6}$/.test(form.color)) errors.color = "格式 #RRGGBB";
  if (!Number.isFinite(form.ord)) errors.ord = "须为整数";
  return Object.keys(errors).length === 0;
};

const save = async () => {
  formError.value = "";
  if (!validate()) return;
  saving.value = true;
  try {
    const body = {
      name: form.name.trim(),
      en: form.en.trim(),
      color: form.color.trim(),
      ord: Math.trunc(form.ord),
    };
    if (isEdit.value) {
      await $fetch(`/api/admin/sectors/${props.record!.id}`, { method: "PUT", body });
    } else {
      await $fetch("/api/admin/sectors", { method: "POST", body: { ...body, id: form.id.trim() } });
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
        <DialogTitle>{{ isEdit ? "编辑星区" : "新建星区" }}</DialogTitle>
      </DialogHeader>
      <form id="sector-form" class="grid max-h-[65vh] gap-4 overflow-y-auto px-1.5 py-1" :noValidate="true" @submit.prevent="save">
        <div class="grid gap-2">
          <Label for="sector-id">标识</Label>
          <Input
            id="sector-id"
            v-model="form.id"
            :disabled="isEdit || saving"
            autocomplete="off"
            :aria-invalid="!!errors.id"
            :aria-describedby="errors.id ? 'sector-id-error' : undefined"
          />
          <p v-if="errors.id" id="sector-id-error" class="text-sm text-destructive">{{ errors.id }}</p>
        </div>
        <div class="grid gap-2">
          <Label for="sector-name">名称</Label>
          <Input
            id="sector-name"
            v-model="form.name"
            :disabled="saving"
            autocomplete="off"
            :aria-invalid="!!errors.name"
            :aria-describedby="errors.name ? 'sector-name-error' : undefined"
          />
          <p v-if="errors.name" id="sector-name-error" class="text-sm text-destructive">{{ errors.name }}</p>
        </div>
        <div class="grid gap-2">
          <Label for="sector-en">英文</Label>
          <Input id="sector-en" v-model="form.en" :disabled="saving" autocomplete="off" />
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div class="grid gap-2">
            <Label for="sector-color">颜色</Label>
            <div class="flex items-center gap-2">
              <input
                type="color"
                :value="pickerColor"
                :disabled="saving"
                aria-label="选择颜色"
                class="h-9 w-9 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-1 disabled:cursor-not-allowed disabled:opacity-50"
                @input="onPick"
              />
              <Input
                id="sector-color"
                v-model="form.color"
                :disabled="saving"
                autocomplete="off"
                class="font-mono"
                :aria-invalid="!!errors.color"
                :aria-describedby="errors.color ? 'sector-color-error' : undefined"
              />
            </div>
            <p v-if="errors.color" id="sector-color-error" class="text-sm text-destructive">{{ errors.color }}</p>
          </div>
          <div class="grid gap-2">
            <Label for="sector-ord">排序</Label>
            <Input
              id="sector-ord"
              v-model.number="form.ord"
              type="number"
              inputmode="numeric"
              :disabled="saving"
              :aria-invalid="!!errors.ord"
              :aria-describedby="errors.ord ? 'sector-ord-error' : undefined"
            />
            <p v-if="errors.ord" id="sector-ord-error" class="text-sm text-destructive">{{ errors.ord }}</p>
          </div>
        </div>
        <p v-if="formError" role="alert" class="text-sm text-destructive">{{ formError }}</p>
      </form>
      <DialogFooter>
        <Button variant="outline" :disabled="saving" @click="emit('update:open', false)">取消</Button>
        <Button type="submit" form="sector-form" :disabled="saving">保存</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
