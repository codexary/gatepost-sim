import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 28082,
    proxy: { '/ws': { target: 'http://127.0.0.1:28080', ws: true } },
  },
});
