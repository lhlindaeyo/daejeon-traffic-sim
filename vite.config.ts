import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE ?? '/',
  server: { proxy: { '/api': process.env.DEMO_API_URL ?? 'http://127.0.0.1:3000' } },
});
