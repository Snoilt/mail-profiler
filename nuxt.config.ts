export default defineNuxtConfig({
  modules: ['@nuxt/ui'],
  css: ['~/assets/css/main.css'],
  ssr: false,
  devtools: { enabled: false },
  compatibilityDate: '2026-12-01',
  nitro: {
    preset: 'bun',
  },
  typescript: {
    strict: true,
  },
})
