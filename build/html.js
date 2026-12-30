import IconsLib from "../src/lib/icons-library.js";

const ICON = /<svg data-icon="(\w+)"><\/svg>/g;
const COMMENT = /<!--[\s\S]*?-->/g;
const BETWEEN_TAGS = />\s+</g;
const WHITESPACE = /\s{2,}|\n/g;
const TAG_END = /\s+(\/?>)/g;

function inlineIcons(html) {
  return html.replace(ICON, (match, name) => {
    if (!IconsLib[name]) throw new Error(`Icon "${name}" not found in icons-library.js`);
    return `<svg class="icon" viewBox="0 0 24 24"><path d="${IconsLib[name]}"/></svg>`;
  });
}

function collapse(html) {
  return html
    .replace(COMMENT, "")
    .replace(BETWEEN_TAGS, "><")
    .replace(WHITESPACE, " ")
    .replace(TAG_END, "$1")
    .trim();
}

function reactorHtml() {
  let isBuild = false;
  return {
    name: "reactor-html",
    configResolved(config) {
      isBuild = config.command === "build";
    },
    transformIndexHtml: {
      order: "pre",
      handler: html => (isBuild ? collapse(inlineIcons(html)) : inlineIcons(html))
    }
  };
}

function devConsole() {
  return {
    name: "reactor-dev-console",
    apply: "serve",
    transformIndexHtml: () => [
      { tag: "script", attrs: { src: "https://cdn.jsdelivr.net/npm/eruda@3" }, injectTo: "head" },
      { tag: "script", children: "window.eruda?.init()", injectTo: "head" }
    ]
  };
}

export { collapse, inlineIcons, reactorHtml, devConsole };
