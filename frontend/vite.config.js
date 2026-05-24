import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,   // expone en LAN para probar desde el móvil
    port: 5173,
  },
  build: {
    sourcemap: false,
    outDir: 'dist',
  },
});
