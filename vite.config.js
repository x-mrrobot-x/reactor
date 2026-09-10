import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { minify } from "html-minifier-terser";

const minifyHtml = () => ({
  name: "minify-html",
  enforce: "post",
  apply: "build",
  async generateBundle(_, bundle) {
    for (const [name, file] of Object.entries(bundle)) {
      if (file.type === "asset" && name.endsWith(".html")) {
        file.source = await minify(file.source.toString(), {
          collapseWhitespace: true,
          removeComments: true,
          minifyCSS: true,
          minifyJS: true
        });
      }
    }
  }
});

export default defineConfig({
  // O bundle final é carregado como arquivo local dentro da WebView do
  // Tasker (não a partir da raiz de um domínio), então os caminhos
  // precisam ser relativos ao próprio index.html.
  base: "./",

  server: {
    host: true,
    port: 5173
  },

  build: {
    outDir: "dist",
    emptyOutDir: true,
    // Inlina tudo (JS, CSS, logo.webp) para o resultado ser um único
    // index.html autocontido — mais simples de carregar na WebView do Tasker.
    assetsInlineLimit: 100_000_000
  },

  plugins: [viteSingleFile({ useRecommendedBuildConfig: true }), minifyHtml()]
});
