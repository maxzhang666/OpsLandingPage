export default defineNuxtRouteMiddleware(async (to) => {
  if (process.client) return;
  const { data } = await useFetch<{ authed: boolean }>("/api/admin/auth/status", {
    key: "admin-auth-status",
  });
  if (!data.value?.authed) {
    return navigateTo({ path: "/admin/login", query: { next: to.fullPath } });
  }
});
