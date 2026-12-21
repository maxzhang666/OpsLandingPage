import tailwindcss from '@tailwindcss/vite';
import UnoCSS from 'unocss/vite';

export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  devtools: { enabled: true },
  css: [
    '~/assets/css/styles.css',
    '~/assets/css/tailwind.css',
  ],
  vite: {
    plugins: [tailwindcss(), UnoCSS()],
  },
  components: [
    { path: '~/components/ui', extensions: ['vue'] },
    { path: '~/components/admin', prefix: 'Admin', extensions: ['vue'] },
    '~/components',
  ],
  runtimeConfig: {
    adminPassword: '',
    adminSessionSecret: '',
    public: {
      siteUrl: '',
    },
  },
  nitro: {
    preset: 'node-server',
  },
});
