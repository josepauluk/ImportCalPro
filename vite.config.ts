import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // CRITICO PARA HOSTGATOR:
  // Esto asegura que los archivos CSS y JS se busquen en la carpeta actual
  // y no en la raíz del dominio.
  base: './', 
  build: {
    outDir: 'dist',
  }
});