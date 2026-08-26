import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/bilan-pei/", // remplacez par le nom exact de votre dépôt GitHub, entre slashes
});