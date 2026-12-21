<script setup lang="ts">
import { LoaderCircle } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const props = withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    description?: string;
    confirmText?: string;
    destructive?: boolean;
    loading?: boolean;
  }>(),
  { confirmText: "确认", destructive: false, loading: false },
);

const emit = defineEmits<{
  "update:open": [boolean];
  confirm: [];
}>();
</script>

<template>
  <AlertDialog :open="props.open" @update:open="(v) => emit('update:open', v)">
    <AlertDialogContent>
      <AlertDialogHeader class="text-start">
        <AlertDialogTitle>{{ props.title }}</AlertDialogTitle>
        <AlertDialogDescription v-if="props.description">{{ props.description }}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <Button variant="outline" :disabled="props.loading" @click="emit('update:open', false)">取消</Button>
        <Button
          :variant="props.destructive ? 'destructive' : 'default'"
          :disabled="props.loading"
          @click="emit('confirm')"
        >
          <LoaderCircle v-if="props.loading" class="size-4 animate-spin" />
          {{ props.confirmText }}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
