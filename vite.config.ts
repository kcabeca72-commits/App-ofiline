import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "./", // caminhos relativos: funciona em qualquer hospedagem e dentro do APK
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["pwa-192.png", "pwa-512.png", "apple-touch-icon.png"],
      manifest: {
        name: "K-BEÇA Torneadora e Retífica",
        short_name: "K-BEÇA",
        description: "Gestão off-line de ordens de serviço e caixa da oficina.",
        lang: "pt-BR",
        theme_color: "#0B192C",
        background_color: "#0B192C",
        display: "standalone",
        orientation: "portrait",
        start_url: "./",
        scope: "./",
        icons: [
          { src: "pwa-192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512.png", sizes: "512x512", type: "image/png" },
          { src: "pwa-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,svg,ico,webmanifest}"],
        navigateFallback: "index.html",
      },
    }),
  ],
});
