export type AdminTheme = "light" | "dark";

export function useAdminTheme() {
  const cookie = useCookie<string>("admin-theme", {
    default: () => "dark",
    path: "/",
    maxAge: 31536000,
    sameSite: "lax",
  });
  const theme = useState<AdminTheme>("admin-theme", () =>
    cookie.value === "light" ? "light" : "dark",
  );
  const setTheme = (value: AdminTheme) => {
    theme.value = value;
    cookie.value = value;
  };
  const toggleTheme = () => setTheme(theme.value === "dark" ? "light" : "dark");
  return { theme, setTheme, toggleTheme };
}
