<script setup lang="ts">
import { ref } from "vue";
import { toast } from "vue-sonner";
import { Globe, LayoutDashboard, Layers, Mail, Settings as SettingsIcon } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

definePageMeta({ layout: "admin", middleware: "admin-auth" });

interface Settings {
  siteTitle: string;
  siteDescription: string;
  brandName: string;
  contactEmail: string;
  heroTitle: string;
  heroSub: string;
  ctaTitle: string;
  ctaDesc: string;
  ctaEmailSubject: string;
  footerText: string;
}

const SECTIONS = [
  { id: "site", label: "站点", icon: SettingsIcon },
  { id: "hero", label: "首页", icon: LayoutDashboard },
  { id: "cta", label: "行动号召", icon: Layers },
  { id: "contact", label: "联系方式", icon: Mail },
  { id: "footer", label: "页脚", icon: Globe },
] as const;

const url = useUrlQuery();
const activeSection = computed(() => {
  const s = url.get("section");
  return SECTIONS.some((x) => x.id === s) ? s : "site";
});
const setSection = (id: string) => url.set({ section: id });

const { data } = await useFetch<Settings>("/api/admin/settings");
const form = reactive<Settings>({
  siteTitle: "",
  siteDescription: "",
  brandName: "",
  contactEmail: "",
  heroTitle: "",
  heroSub: "",
  ctaTitle: "",
  ctaDesc: "",
  ctaEmailSubject: "",
  footerText: "",
});
watch(
  data,
  (d) => {
    if (d) Object.assign(form, d);
  },
  { immediate: true },
);

const saving = ref(false);
const error = ref("");

const save = async () => {
  saving.value = true;
  error.value = "";
  try {
    await $fetch("/api/admin/settings", { method: "PUT", body: form });
    toast.success("已保存");
  } catch (e: any) {
    error.value = e.data?.statusMessage || "保存失败";
  } finally {
    saving.value = false;
  }
};

const isVisible = (id: string) => activeSection.value === id;
</script>

<template>
  <AdminPageShell title="站点设置" fixed>
    <div class="flex min-h-0 flex-1 flex-col">
      <div class="flex flex-col gap-8 lg:flex-row lg:space-x-12">
        <aside class="lg:sticky lg:top-0 lg:w-1/5">
          <div class="max-md:hidden lg:block">
            <ScrollArea class="max-lg:hidden">
              <nav class="flex flex-col gap-1 px-1 py-1" aria-label="设置分类">
                <button
                  v-for="s in SECTIONS"
                  :key="s.id"
                  type="button"
                  class="flex items-center gap-2 rounded-md px-2 py-1.5 text-start text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  :class="
                    activeSection === s.id
                      ? 'bg-muted font-medium text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  "
                  @click="setSection(s.id)"
                >
                  <component :is="s.icon" class="size-4" />
                  {{ s.label }}
                </button>
              </nav>
            </ScrollArea>
            <div class="hidden overflow-x-auto md:block lg:hidden">
              <div class="flex gap-1 px-1 py-1">
                <button
                  v-for="s in SECTIONS"
                  :key="s.id"
                  type="button"
                  class="flex shrink-0 items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  :class="
                    activeSection === s.id
                      ? 'bg-muted font-medium text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  "
                  @click="setSection(s.id)"
                >
                  <component :is="s.icon" class="size-4" />
                  {{ s.label }}
                </button>
              </div>
            </div>
            <div class="md:hidden">
              <Select :model-value="activeSection" @update:model-value="(v) => setSection(String(v))">
                <SelectTrigger class="h-9 w-full"><SelectValue /></SelectTrigger>
                <SelectContent position="popper" align="start">
                  <SelectItem v-for="s in SECTIONS" :key="s.id" :value="s.id">{{ s.label }}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </aside>

        <div class="min-h-0 flex-1 overflow-y-auto px-1 pb-8 lg:max-w-xl">
          <form class="space-y-8" @submit.prevent="save">
            <section v-show="isVisible('site')" class="space-y-4">
              <h3 class="text-base font-medium">{{ SECTIONS[0].label }}</h3>
              <div class="grid gap-2">
                <Label for="f-site-title">站点标题</Label>
                <Input id="f-site-title" v-model="form.siteTitle" />
              </div>
              <div class="grid gap-2">
                <Label for="f-site-desc">站点描述</Label>
                <Textarea id="f-site-desc" v-model="form.siteDescription" rows="2" />
              </div>
              <div class="grid gap-2">
                <Label for="f-brand">品牌名</Label>
                <Input id="f-brand" v-model="form.brandName" />
              </div>
            </section>

            <section v-show="isVisible('hero')" class="space-y-4">
              <h3 class="text-base font-medium">{{ SECTIONS[1].label }}</h3>
              <div class="grid gap-2">
                <Label for="f-hero-title">Hero 标题</Label>
                <Input id="f-hero-title" v-model="form.heroTitle" />
                <p class="text-sm text-muted-foreground">可用 &lt;hl&gt; 标记高亮片段</p>
              </div>
              <div class="grid gap-2">
                <Label for="f-hero-sub">Hero 副标题</Label>
                <Textarea id="f-hero-sub" v-model="form.heroSub" rows="2" />
              </div>
            </section>

            <section v-show="isVisible('cta')" class="space-y-4">
              <h3 class="text-base font-medium">{{ SECTIONS[2].label }}</h3>
              <div class="grid gap-2">
                <Label for="f-cta-title">标题</Label>
                <Input id="f-cta-title" v-model="form.ctaTitle" />
              </div>
              <div class="grid gap-2">
                <Label for="f-cta-desc">描述</Label>
                <Textarea id="f-cta-desc" v-model="form.ctaDesc" rows="2" />
              </div>
              <div class="grid gap-2">
                <Label for="f-cta-subject">邮件主题</Label>
                <Input id="f-cta-subject" v-model="form.ctaEmailSubject" />
              </div>
            </section>

            <section v-show="isVisible('contact')" class="space-y-4">
              <h3 class="text-base font-medium">{{ SECTIONS[3].label }}</h3>
              <div class="grid gap-2">
                <Label for="f-contact">联系邮箱</Label>
                <Input id="f-contact" v-model="form.contactEmail" type="email" autocomplete="off" />
              </div>
            </section>

            <section v-show="isVisible('footer')" class="space-y-4">
              <h3 class="text-base font-medium">{{ SECTIONS[4].label }}</h3>
              <div class="grid gap-2">
                <Label for="f-footer">页脚文本</Label>
                <Input id="f-footer" v-model="form.footerText" />
              </div>
            </section>

            <Separator />

            <div class="flex items-center gap-3">
              <Button type="submit" :disabled="saving">保存更改</Button>
              <span v-if="error" role="alert" class="text-sm text-destructive">{{ error }}</span>
            </div>
          </form>
        </div>
      </div>
    </div>
  </AdminPageShell>
</template>
