import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 开发期把 /history.json 代理到 Debian 上的静态服务(:8091)；
// 生产构建后由同一静态服务提供，前端仍用相对路径 /history.json。
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/history.json': { target: 'http://192.168.24.10:8091', changeOrigin: true },
    },
  },
  build: { outDir: 'dist' },
})
