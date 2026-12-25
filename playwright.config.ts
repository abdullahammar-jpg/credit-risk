import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  timeout: 60_000, // komputer yang sedang sibuk bisa membuat satu uji berjalan jauh lebih lama
  reporter: 'list',
  use: { baseURL: 'http://localhost:4173', channel: process.env.PW_CHANNEL ?? 'msedge', contextOptions: { reducedMotion: 'reduce' } },
  webServer: { command: 'npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173', reuseExistingServer: true },
})
