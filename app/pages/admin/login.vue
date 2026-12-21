<script setup lang="ts">
import { LoaderCircle } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import AdminPasswordInput from "@/components/admin/PasswordInput.vue";
import AdminThemeSwitch from "@/components/admin/ThemeSwitch.vue";

definePageMeta({ layout: false });

const route = useRoute();
const password = ref("");
const error = ref("");
const loading = ref(false);

const next = computed(() => {
  const n = route.query.next;
  return typeof n === "string" && n.startsWith("/admin") ? n : "/admin";
});

const submit = async () => {
  error.value = "";
  loading.value = true;
  try {
    await $fetch("/api/admin/auth/login", { method: "POST", body: { password: password.value } });
    navigateTo(next.value);
  } catch (e: any) {
    error.value = e.data?.statusMessage || "密码错误";
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <main class="relative grid min-h-svh grid-cols-1 items-center justify-center bg-background px-4 py-8">
    <div class="absolute end-4 top-4"><AdminThemeSwitch /></div>
    <div class="mx-auto flex w-full max-w-md flex-col justify-center gap-2 sm:p-8">
      <Card class="w-full max-w-sm gap-4">
        <CardHeader>
          <CardTitle class="text-lg tracking-tight">登录</CardTitle>
        </CardHeader>
        <CardContent>
          <form class="grid gap-3" @submit.prevent="submit">
            <div class="grid gap-2">
              <Label for="pw">密码</Label>
              <AdminPasswordInput
                id="pw"
                v-model="password"
                :invalid="!!error"
                :describedby="error ? 'pw-error' : undefined"
                :disabled="loading"
              />
              <p v-if="error" id="pw-error" role="alert" class="text-sm text-destructive">{{ error }}</p>
            </div>
            <Button type="submit" class="mt-2 w-full" :disabled="loading">
              <LoaderCircle v-if="loading" class="size-4 animate-spin" />
              {{ loading ? "登录中…" : "登录" }}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  </main>
</template>
