import EventBus from "./event-bus.js";
import Logger from "./logger.js";
import Environment from "./env.js";
import AppState from "./app-state.js";
import ptTranslations from "../i18n/pt.json" with { type: "json" };
import enTranslations from "../i18n/en.json" with { type: "json" };
import esTranslations from "../i18n/es.json" with { type: "json" };

const TRANSLATIONS_BY_LOCALE = {
  pt: ptTranslations,
  en: enTranslations,
  es: esTranslations
};

const SUPPORTED = ["pt", "en", "es"];

let locale = "en";
let translations = {};

function interpolate(str, params) {
  if (!params || typeof str !== "string") return str;
  return str.replace(/\{\{(\w+)\}\}/g, (_, key) => (key in params ? params[key] : `{{${key}}}`));
}

function resolvePath(obj, parts) {
  let value = obj;
  for (const part of parts) {
    if (value == null || typeof value !== "object") return null;
    value = value[part];
  }
  return value;
}

function resolvePluralKey(key) {
  const parts = key.split(".");
  parts[parts.length - 1] += "_plural";
  return parts;
}

function resolveValue(key, params) {
  const value = resolvePath(translations, key.split("."));
  if (typeof value !== "string") return null;
  if (params && typeof params.n === "number" && params.n !== 1) {
    const plural = resolvePath(translations, resolvePluralKey(key));
    if (typeof plural === "string") return plural;
  }
  return value;
}

function t(key, params) {
  const value = resolveValue(key, params);
  if (value === null) {
    Logger.warn("[i18n]: ", { key, params });
    return key;
  }
  return interpolate(value, params);
}

async function loadTranslations(lang) {
  try {
    const data = TRANSLATIONS_BY_LOCALE[lang];
    if (!data || Object.keys(data).length === 0) throw new Error("Empty translation data");
    return data;
  } catch (err) {
    Logger.error(`[I18n] Failed to load translations for "${lang}":`, err);
    return {};
  }
}

function applyDOM() {
  document.documentElement.lang = locale;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const translated = t(el.dataset.i18n);
    if (translated !== el.dataset.i18n) el.textContent = translated;
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    const translated = t(el.dataset.i18nPlaceholder);
    if (translated !== el.dataset.i18nPlaceholder) el.placeholder = translated;
  });
}

function getLocale() {
  return locale;
}

async function setLocale(lang) {
  if (!SUPPORTED.includes(lang)) return;
  const loaded = await loadTranslations(lang);
  if (Object.keys(loaded).length === 0) return;
  locale = lang;
  translations = loaded;
  applyDOM();
  EventBus.emit("i18n:changed", { locale: lang });
}

async function init() {
  const preferred = AppState.getSettings().language || Environment.getSystemLanguage();
  const target = SUPPORTED.includes(preferred) ? preferred : "en";
  const loaded = await loadTranslations(target);
  locale = target;
  translations = Object.keys(loaded).length > 0 ? loaded : {};
  applyDOM();
}

export default { init, t, setLocale, getLocale, SUPPORTED };
