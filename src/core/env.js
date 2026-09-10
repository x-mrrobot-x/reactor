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
  async function exportConfigDirect(config) {
    try {
      const dir = "/storage/emulated/0/Download";
      await Tasker.createDirectory({ dir, createParents: true });
      const fileName = `reactor-backup-${Date.now()}.json`;
      await Tasker.writeFile({
        path: `${dir}/${fileName}`,
        text: JSON.stringify(config, null, 2),
        append: false
      });
      return { ok: true, message: I18n.t("system.exportedTo", { fileName }) };
    } catch (error) {
      return { ok: false, error: I18n.t("system.exportFailed", { error: error.message }) };
    }
  }

  function onTaskResponse(base64) {
    let jsonText;
    try {
      jsonText = decodeURIComponent(escape(atob(base64)));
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

    TaskQueue.settle(
      parsed.id,
      parsed.payload || { ok: false, error: I18n.t("system.missingPayload") }
    );
  }
  window.onTaskResponse = onTaskResponse;

  async function dispatchTask(action, payload) {
    const { id, promise } = TaskQueue.enqueue(TASK_TIMEOUT_MS);

    const variables = {
      action: action,
      config: JSON.stringify(payload || {}),
      call_id: id
    };

    try {
      await Tasker.runTask({ name: TASK_NAME, variables, priority: 5 });
    } catch (error) {
      TaskQueue.fail(id, I18n.t("system.dispatchFailed", { error: error.message }));
    }

    return promise;
  }

  function runAction(action, payload) {
    if (action === "export_config") {
      return exportConfigDirect((payload || {}).config);
    }
    return dispatchTask(action, payload);
  }

  return { isWeb: false, runAction, getSystemLanguage };
}

function WebEnvironment() {
  let store = null;
  let monitorActive = false;
  let monitorStartedAt = null;

  async function runAction(action, payload) {
    payload = payload || {};
    switch (action) {
      case "get_status":
        return {
          ok: true,
          monitorActive,
          monitorStartedAt,
          clipboardOverlayPermission: true,
          config: store ? Utils.deepClone(store) : null
        };

      case "toggle_monitor":
        monitorActive = !monitorActive;
        monitorStartedAt = monitorActive ? Date.now() : null;
        return {
          ok: true,
          monitorActive,
          monitorStartedAt,
          message: monitorActive ? I18n.t("system.monitorStarted") : I18n.t("system.monitorStopped")
        };

      case "save_config":
        store = Utils.deepClone(payload.config);
        return {
          ok: true,
          monitorActive,
          message: I18n.t("system.configSaved")
        };

      case "export_config":
        try {
          const blob = new Blob([JSON.stringify(payload.config, null, 2)], {
            type: "application/json"
          });
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = "reactor.json";
          document.body.appendChild(link);
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          return { ok: true, monitorActive, message: I18n.t("settings.toast.exported") };
        } catch (error) {
          return { ok: false, error: I18n.t("system.exportFailed", { error: error.message }) };
        }

      default:
        return { ok: false, error: I18n.t("system.unknownAction", { action }) };
    }
  }

  return { isWeb: true, runAction, getSystemLanguage };
}

const isTaskerAvailable = typeof Tasker !== "undefined";

export default isTaskerAvailable ? TaskerEnvironment() : WebEnvironment();
