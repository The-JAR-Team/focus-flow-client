import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/focus-flow-client/',
  plugins: [react()],
  optimizeDeps: {
    // Pre-bundling moves its .wasm files to where it cannot find them.
    exclude: ['onnxruntime-web'],
  },
});
