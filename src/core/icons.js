import DOM from "../lib/dom.js";
import Logger from "./logger.js";
import IconsLib from "../lib/icons-library.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const cache = new Map();

function build(name) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "icon");
  svg.setAttribute("viewBox", "0 0 24 24");
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", IconsLib[name] || "");
  svg.appendChild(path);
  return svg;
}

function create(name) {
  if (!IconsLib[name]) Logger.warn(`[Icons] Icon "${name}" not found.`);
  if (!cache.has(name)) cache.set(name, build(name));
  return cache.get(name).cloneNode(true);
}

function set(target, name) {
  target.replaceChildren(create(name));
}

function button(className, name, title) {
  const btn = DOM.el("button", className);
  btn.type = "button";
  btn.title = title;
  btn.appendChild(create(name));
  return btn;
}

function labeled(className, name, text) {
  const btn = DOM.el("button", className);
  btn.type = "button";
  btn.append(create(name), DOM.el("span", null, text));
  return btn;
}

export default { create, set, button, labeled };
