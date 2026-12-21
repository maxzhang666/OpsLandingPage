<script setup lang="ts">
import { ref } from "vue";
import {
  ChevronsUpDown,
  Globe,
  LayoutDashboard,
  Layers,
  LogOut,
  Settings,
  ShieldCheck,
} from "@lucide/vue";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const route = useRoute();
const { setOpenMobile } = useSidebar();
const loggingOut = ref(false);

const navGroups = [
  {
    title: "管理",
    items: [
      { label: "概览", to: "/admin", icon: LayoutDashboard },
      { label: "星区", to: "/admin/sectors", icon: Layers },
      { label: "星球", to: "/admin/planets", icon: Globe },
    ],
  },
  {
    title: "系统",
    items: [{ label: "站点设置", to: "/admin/settings", icon: Settings }],
  },
];

const isActive = (to: string) =>
  to === "/admin" ? route.path === "/admin" : route.path === to || route.path.startsWith(`${to}/`);

const logoutOpen = ref(false);
const logout = async () => {
  loggingOut.value = true;
  try {
    await $fetch("/api/admin/auth/logout", { method: "POST" });
    await navigateTo("/admin/login");
  } finally {
    loggingOut.value = false;
    logoutOpen.value = false;
  }
};
</script>

<template>
  <Sidebar collapsible="icon">
    <SidebarHeader>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton size="lg" as-child>
            <NuxtLink to="/admin">
              <div
                class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
              >
                <svg viewBox="0 0 28 28" width="16" height="16" aria-hidden="true">
                  <rect x="1" y="1" width="26" height="26" rx="7" fill="none" stroke="currentColor" stroke-width="1.5" />
                  <circle cx="9" cy="9" r="2.4" fill="currentColor" />
                  <circle cx="19" cy="14" r="2.4" fill="currentColor" opacity="0.6" />
                  <circle cx="9" cy="19" r="2.4" fill="currentColor" opacity="0.8" />
                </svg>
              </div>
              <div class="grid flex-1 text-start text-sm leading-tight">
                <span class="truncate font-semibold">CSM</span>
                <span class="truncate text-xs text-muted-foreground">Admin</span>
              </div>
            </NuxtLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeader>

    <SidebarContent>
      <SidebarGroup v-for="group in navGroups" :key="group.title">
        <SidebarGroupLabel>{{ group.title }}</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem v-for="item in group.items" :key="item.to">
              <SidebarMenuButton as-child :is-active="isActive(item.to)" :tooltip="item.label">
                <NuxtLink :to="item.to" @click="setOpenMobile(false)">
                  <component :is="item.icon" />
                  <span>{{ item.label }}</span>
                </NuxtLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>

    <SidebarFooter>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu v-model:open="logoutOpen">
            <DropdownMenuTrigger as-child>
              <SidebarMenuButton
                size="lg"
                class="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              >
                <div class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-accent">
                  <ShieldCheck class="size-4" />
                </div>
                <div class="grid flex-1 text-start text-sm leading-tight">
                  <span class="truncate font-semibold">管理员</span>
                  <span class="truncate text-xs text-muted-foreground">已登录</span>
                </div>
                <ChevronsUpDown class="ms-auto size-4" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" class="w-56">
              <DropdownMenuLabel class="text-xs font-normal text-muted-foreground">管理员</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem as-child>
                <NuxtLink to="/admin/settings">
                  <Settings class="size-4" />
                  站点设置
                </NuxtLink>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem class="text-destructive focus:text-destructive" :disabled="loggingOut" @click="logout">
                <LogOut class="size-4" />
                退出登录
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooter>
    <SidebarRail />
  </Sidebar>
</template>
