import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { existsSync, readdirSync } from 'node:fs'

function media(directory: string, pattern: RegExp) {
  if (!existsSync(directory)) return []
  return readdirSync(directory).filter((file) => pattern.test(file)).sort()
}

export default defineConfig({
  plugins: [react()],
  define: {
    __SONGS__: JSON.stringify(media('public/music', /\.(mp3|aac|m4a|wav|ogg)$/i)),
    __PHOTOS__: JSON.stringify(media('public/photos', /\.(jpe?g|png|webp)$/i)),
  },
  build: { chunkSizeWarningLimit: 1100 },
})
