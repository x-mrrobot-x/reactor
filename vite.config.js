import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { devConsole, reactorHtml } from "./build/html.js";

export default defineConfig({
  base: "./",

  server: {
    host: true,
    port: 5173
  },

  build: {
    target: "chrome111",
    modulePreload: false,
    reportCompressedSize: false
  },

  plugins: [reactorHtml(), devConsole(), viteSingleFile()]
});
