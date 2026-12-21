<script setup lang="ts">
import { Eye, EyeOff } from "@lucide/vue";
import { Input } from "@/components/ui/input";

const props = defineProps<{
  id: string;
  name?: string;
  invalid?: boolean;
  describedby?: string;
  disabled?: boolean;
  autocomplete?: string;
}>();
const model = defineModel<string>({ required: true });
const visible = ref(false);
</script>

<template>
  <div class="relative">
    <Input
      :id="props.id"
      v-model="model"
      :name="props.name"
      :type="visible ? 'text' : 'password'"
      :autocomplete="props.autocomplete ?? 'current-password'"
      :disabled="props.disabled"
      class="pr-10"
      :aria-invalid="props.invalid || undefined"
      :aria-describedby="props.describedby"
    />
    <button
      type="button"
      class="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"
      :aria-label="visible ? '隐藏密码' : '显示密码'"
      :aria-pressed="visible"
      :disabled="props.disabled"
      @click="visible = !visible"
    >
      <EyeOff v-if="visible" class="size-4" />
      <Eye v-else class="size-4" />
    </button>
  </div>
</template>
