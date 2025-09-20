import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { fileURLToPath } from "url";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [
    react(),
    runtimeErrorOverlay(),
    ...(process.env.NODE_ENV !== "production" &&
    process.env.REPL_ID !== undefined
      ? [
          await import("@replit/vite-plugin-cartographer").then((m) =>
            m.cartographer(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "client", "src"),
      "@shared": path.resolve(__dirname, "shared"),
      "@assets": path.resolve(__dirname, "attached_assets"),
    },
  },
  root: path.resolve(__dirname, "client"),
  build: {
    outDir: path.resolve(__dirname, "dist/public"),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          ui: ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu'],
          // Chunk separado para componentes de cámara para mejor caching
          camera: ['lucide-react'],
        },
      },
      // Aumentar límites para builds grandes
      maxParallelFileOps: 10,
    },
    // Aumentar límites de chunk para mejor rendimiento con muchas cámaras
    chunkSizeWarningLimit: 1000,
  },
  server: {
    port: 8899,
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:9700',
        changeOrigin: true,
        timeout: 30000, // Aumentar timeout significativamente
        // Configuración para mejor manejo de conexiones concurrentes
        proxyTimeout: 30000,
      }
    },
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
    watch: {
      usePolling: true,
      interval: 1000, // Reducir frecuencia de polling para mejor rendimiento
    },
    hmr: {
      overlay: false,
      port: 0,
    },
    // Configuración adicional para mejor rendimiento con muchas conexiones
    headers: {
      'Cache-Control': 'no-cache',
    },
  },
  optimizeDeps: {
    include: ['react', 'react-dom', '@tanstack/react-query'],
    // Excluir módulos grandes que no necesitan optimización
    exclude: ['@replit/vite-plugin-cartographer'],
  },
  // Configuración adicional para mejor rendimiento
  esbuild: {
    // Aumentar límites de memoria para builds grandes
    keepNames: false,
  },
  // Variables de entorno para configuración de límites
  define: {
    __CAMERA_GRID_LIMIT__: 128,
    __RTSP_PROXY_TIMEOUT__: 30000,
  },
});
