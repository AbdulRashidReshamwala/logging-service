import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  root: 'src/viewer',
  build: {
    outDir: '../../dist-frontend',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  define: {
    // Environment variables for production
    __API_BASE_URL__: process.env.NODE_ENV === 'production' 
      ? JSON.stringify('https://your-backend-url.elasticbeanstalk.com')
      : JSON.stringify('http://localhost:3000'),
  },
});