import { resolve } from 'path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: {
    build: {
      rollupOptions: {
        // regedit (a transitive dep of node-simconnect, used for Windows registry lookups) ships
        // static .wsf helper scripts it locates via a relative path from its own module file.
        // Bundling it breaks that path, so it needs to stay a plain require() from node_modules.
        external: ['regedit', 'node-simconnect']
      }
    }
  },
  preload: {},
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src')
      }
    },
    plugins: [react()]
  }
})
