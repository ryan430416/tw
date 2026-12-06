import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        // 保留可讀的變數與函式名稱：仍壓縮與移除空白，但不把名稱縮成 e、t、n。
        minify: {
          compress: {
            keepNames: { function: true, class: true },
          },
          mangle: false,
          codegen: true,
        },
      },
    },
  },
})
