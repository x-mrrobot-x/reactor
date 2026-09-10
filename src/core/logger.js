const LEVELS = { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3, NONE: 4 };
let currentLevel = LEVELS.DEBUG;

const PREFIX_MAP = {
  [LEVELS.DEBUG]: "🐞 DEBUG",
  [LEVELS.INFO]: "ℹ  INFO",
  [LEVELS.WARN]: "⚠  WARN",
  [LEVELS.ERROR]: "🔥 ERROR"
};
const METHOD_MAP = {
  [LEVELS.DEBUG]: "log",
  [LEVELS.INFO]: "info",
  [LEVELS.WARN]: "warn",
  [LEVELS.ERROR]: "error"
};

function init({ level } = {}) {
  const levelName = level?.toUpperCase();
  if (levelName && LEVELS[levelName] !== undefined) currentLevel = LEVELS[levelName];
}

function log(level, message, ...args) {
  if (level < currentLevel) return;
  const methodName = METHOD_MAP[level];
  if (!methodName || !console[methodName]) return;
  const timestamp = `[${new Date().toISOString()}]`;
  console[methodName](`${timestamp} ${PREFIX_MAP[level]}: ${message}`, ...args);
}

const debug = (m, ...a) => log(LEVELS.DEBUG, m, ...a);
const info = (m, ...a) => log(LEVELS.INFO, m, ...a);
const warn = (m, ...a) => log(LEVELS.WARN, m, ...a);
const error = (m, ...a) => log(LEVELS.ERROR, m, ...a);

export default { init, debug, info, warn, error, LEVELS };
