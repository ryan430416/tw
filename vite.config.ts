import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // 不壓縮 JS，讓瀏覽器看到原本的變數名稱，而不是 e、t、n。
    // 不可再設定 rolldownOptions.output.minify，它會覆蓋這個選項並重新啟用壓縮。
    minify: false,
  },
})
