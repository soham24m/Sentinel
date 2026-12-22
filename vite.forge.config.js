import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'forge-dist',
    emptyOutDir: true,
    rollupOptions: { input: 'forge.html' },
  },
});
