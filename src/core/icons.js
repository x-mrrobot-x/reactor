import DOM from "../lib/dom.js";
import Logger from "./logger.js";
import IconsLib from "../lib/icons-library.js";

const SPRITE_CONTAINER_ID = "icon-sprites";
const ICON_PREFIX = "icon-";
const ICON_DEFAULT_ATTRS = {
  viewBox: "0 0 24 24",
  width: "20",
  height: "20",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "1.8",
  "stroke-linecap": "round",
  "stroke-linejoin": "round"
};

function injectSprites() {
  const symbols = Object.entries(IconsLib)
    .map(
      ([name, content]) =>
        `<symbol id="${ICON_PREFIX}${name}" viewBox="${ICON_DEFAULT_ATTRS.viewBox}">${content}</symbol>`
    )
    .join("");
  const container = document.createElement("div");
  container.id = SPRITE_CONTAINER_ID;
  container.style.display = "none";
  container.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg">${symbols}</svg>`;
  document.body.prepend(container);
}

function getSvg(name, attrs = {}) {
  if (!IconsLib[name]) {
    Logger.warn(`[Icons] Icon "${name}" not found.`);
    return "";
  }
  const attrString = Object.entries({ ...ICON_DEFAULT_ATTRS, ...attrs })
    .map(([k, v]) => `${k}="${v}"`)
    .join(" ");
  return `<svg ${attrString}><use href="#${ICON_PREFIX}${name}"/></svg>`;
}

function replace() {
  DOM.qsa("[data-icon]").forEach(el => {
    const name = el.getAttribute("data-icon");
    if (!name) return;
    const icon = getSvg(name, { class: el.className });
    if (icon) el.outerHTML = icon;
  });
}

function iconButton(className, iconName, title) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = className;
  btn.title = title;
  btn.innerHTML = getSvg(iconName);
  return btn;
}

function init() {
  injectSprites();
  replace();
}

export default { init, getSvg, iconButton };
