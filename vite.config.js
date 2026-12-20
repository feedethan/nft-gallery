import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // GitHub Pages serves the site at /nft-gallery/, so assets must use that base
  base: "/nft-gallery/",
  plugins: [react()],
});
