import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Abre o navegador automaticamente ao rodar `npm run dev`.
    open: true,
  },
});
