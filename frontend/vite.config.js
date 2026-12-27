import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('/node_modules/')) return undefined;
          if (id.includes('/@supabase/')) return 'supabase-vendor';
          if (id.includes('/react-dom/') || id.includes('/scheduler/') || /\/react\/[^/]+\.js$/.test(id)) return 'react-vendor';
          if (id.includes('/react-router/') || id.includes('/@remix-run/router/')) return 'router-vendor';
          return undefined;
        }
      }
    }
  }
});
