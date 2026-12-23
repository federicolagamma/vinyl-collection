import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Reachable from the phone on the same Wi-Fi
  server: { host: true, port: 5287 },
  preview: { host: true, port: 5287 },
})
