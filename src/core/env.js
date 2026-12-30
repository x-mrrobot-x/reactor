import Logger from "./logger.js";
import TaskQueue from "./task-queue.js";
import I18n from "./i18n.js";
import Utils from "../lib/utils.js";

const TASK_NAME = "RC 02 - MONITOR CONTROL";
const TASK_TIMEOUT_MS = 12000;

function getSystemLanguage() {
  return ((navigator.language || "en").split("-")[0] || "en").toLowerCase();
}

function TaskerEnvironment() {
  function describeFailure({ code, error }) {
    const key = `system.errors.${code}`;
    const text = code ? I18n.t(key, { detail: error }) : key;
    return text === key ? error : text;
  }

  function onTaskResponse(base64) {
    if (!base64) return;
    let jsonText;
    try {
      const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0));
      jsonText = new TextDecoder().decode(bytes);
    } catch (error) {
      Logger.warn("onTaskResponse: falha ao decodificar base64", error);
      return;
    }

    const parsed = Utils.safeParseJSON(jsonText);
    if (!parsed) {
      Logger.warn("onTaskResponse: JSON inválido", jsonText);
      return;
    }

    if (!parsed.id) {
      Logger.warn("onTaskResponse: resposta sem id", parsed);
      return;
    }

    const payload = parsed.payload || { ok: false, error: I18n.t("system.missingPayload") };
    if (payload.ok === false) payload.error = describeFailure(payload);
    TaskQueue.settle(parsed.id, payload);
  }
  window.onTaskResponse = onTaskResponse;

  async function runAction(action, payload = {}) {
    const { id, promise } = TaskQueue.enqueue(TASK_TIMEOUT_MS);
    const variables = { action, config: JSON.stringify(payload), call_id: id };
    try {
      await Tasker.runTask({ name: TASK_NAME, variables, priority: 5 });
    } catch (error) {
      TaskQueue.fail(id, I18n.t("system.dispatchFailed", { error: error.message }));
    }
    return promise;
  }

  return { isWeb: false, runAction, getSystemLanguage };
}

function WebEnvironment() {
  let store = null;
  let monitorStartedAt = null;

  function status() {
    return { ok: true, monitorActive: !!monitorStartedAt, monitorStartedAt, accessibilityOn: true };
  }

  const actions = {
    get_status: () => ({ ...status(), config: store && Utils.deepClone(store) }),

    get_runtime: () => ({ ...status(), stats: store?.stats, gemini: store?.settings.gemini }),

    start_monitor() {
      monitorStartedAt = Date.now();
      return status();
    },

    stop_monitor() {
      monitorStartedAt = null;
      return status();
    },

    save_config({ config }) {
      store = Utils.deepClone(config);
      return status();
    },

    export_config() {
      const blob = new Blob([JSON.stringify(store, null, 2)], { type: "application/json" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "reactor-backup.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      return { ...status(), fileName: link.download };
    }
  };

  async function runAction(action, payload = {}) {
    return actions[action](payload);
  }

  return { isWeb: true, runAction, getSystemLanguage };
}

const isTaskerAvailable = typeof Tasker !== "undefined";

export default isTaskerAvailable ? TaskerEnvironment() : WebEnvironment();
