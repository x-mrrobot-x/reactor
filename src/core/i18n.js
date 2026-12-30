import AppState from "./app-state.js";
import EventBus from "./event-bus.js";
import Environment from "./env.js";
import Logger from "./logger.js";
import en from "../i18n/en.json" with { type: "json" };
import es from "../i18n/es.json" with { type: "json" };
import pt from "../i18n/pt.json" with { type: "json" };

const TRANSLATIONS = { pt, en, es };
const FALLBACK_LOCALE = "en";

let locale = "";

function resolve(key) {
  return key.split(".").reduce((value, part) => value?.[part], TRANSLATIONS[locale]);
}

function t(key, params = {}) {
  const plural = typeof params.n === "number" && params.n !== 1 ? resolve(`${key}_plural`) : null;
  const text = plural || resolve(key);
  if (typeof text !== "string") {
    Logger.warn(`[I18n] Missing translation: ${key}`);
    return key;
  }
  return text.replace(/\{\{(\w+)\}\}/g, (match, name) => params[name] ?? match);
}

function applyDOM() {
  document.documentElement.lang = locale;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  document.querySelectorAll("[data-i18n-title]").forEach(el => {
    el.title = t(el.dataset.i18nTitle);
  });
}

function getLocale() {
  return locale;
}

function setLocale(lang) {
  if (!TRANSLATIONS[lang] || lang === locale) return;
  locale = lang;
  applyDOM();
  EventBus.emit("i18n:changed", { locale });
}

function init() {
  const lang = AppState.getSettings().language || Environment.getSystemLanguage();
  setLocale(TRANSLATIONS[lang] ? lang : FALLBACK_LOCALE);
}

export default { init, t, setLocale, getLocale };
