import Environment from "./env.js";
import EventBus from "./event-bus.js";
import Toast from "./toast.js";
import Registry from "./registry.js";
import GeminiKeys from "./gemini-keys.js";
import Utils from "../lib/utils.js";

const DEFAULT_CONFIG = {
  providers: {
    keyboard: { enabled: true },
    app: { enabled: false },
    clipboard: { enabled: false },
    notification: { enabled: false }
  },
  rules_by_provider: {
    keyboard: [
      {
        id: "rule_seed1",
        enabled: true,
        name: "Resposta rápida Pix",
        event: { type: "typed_text" },
        conditions: [{ field: "input", operator: "ends_with", value: "@pix" }],
        actions: [
          {
            type: "text_replacer",
            config: { text: "Chave PIX: 123.456.789-00" }
          }
        ]
      },
      {
        id: "rule_seed4",
        enabled: true,
        name: "Perguntar para IA",
        event: { type: "typed_text" },
        conditions: [{ field: "input", operator: "ends_with", value: "@ia" }],
        actions: [
          {
            type: "ai",
            config: {
              inputVariable: "input",
              systemInstructions:
                "Você é um assistente de respostas rápidas integrado ao teclado do usuário. Responda à pergunta ou pedido de forma direta, objetiva e curta — preferencialmente em uma ou duas frases, sem saudações, introduções ou explicações desnecessárias. Vá direto ao ponto, como se estivesse completando o texto que a pessoa está digitando. Não use markdown, listas ou formatação, apenas texto corrido. Se a resposta exigir um dado factual ou numérico, informe apenas o essencial.",
              outputMode: "replace_field"
            }
          }
        ]
      },

      {
        id: "rule_seed5",
        enabled: true,
        name: "Traduzir para Inglês",
        event: { type: "typed_text" },
        conditions: [{ field: "input", operator: "ends_with", value: "@en" }],
        actions: [
          {
            type: "translate",
            config: {
              inputVariable: "input",
              language: "en",
              outputMode: "replace_field"
            }
          }
        ]
      },
      {
        id: "rule_seed6",
        enabled: true,
        name: "Traduzir para Português",
        event: { type: "typed_text" },
        conditions: [{ field: "input", operator: "ends_with", value: "@pt" }],
        actions: [
          {
            type: "translate",
            config: {
              inputVariable: "input",
              language: "pt",
              outputMode: "replace_field"
            }
          }
        ]
      },
      {
        id: "rule_seed7",
        enabled: true,
        name: "Traduzir para Espanhol",
        event: { type: "typed_text" },
        conditions: [{ field: "input", operator: "ends_with", value: "@es" }],
        actions: [
          {
            type: "translate",
            config: {
              inputVariable: "input",
              language: "es",
              outputMode: "replace_field"
            }
          }
        ]
      },

      {
        id: "rule_seed8",
        enabled: true,
        name: "Deixar texto formal",
        event: { type: "typed_text" },
        conditions: [
          { field: "input", operator: "ends_with", value: "@formal" }
        ],
        actions: [
          {
            type: "ai",
            config: {
              inputVariable: "input",
              systemInstructions:
                "Reescreva o texto do usuário utilizando um tom formal e profissional, adequado para e-mails corporativos ou comunicações oficiais. Mantenha o mesmo significado e intenção da mensagem original, apenas ajustando vocabulário, gramática e estrutura das frases para soar mais educado e respeitoso. Não adicione saudações, despedidas ou informações que não estavam no texto original. Responda apenas com o texto reescrito, sem comentários adicionais.",
              outputMode: "replace_field"
            }
          }
        ]
      },
      {
        id: "rule_seed9",
        enabled: true,
        name: "Deixar texto casual",
        event: { type: "typed_text" },
        conditions: [
          { field: "input", operator: "ends_with", value: "@casual" }
        ],
        actions: [
          {
            type: "ai",
            config: {
              inputVariable: "input",
              systemInstructions:
                "Reescreva o texto do usuário utilizando um tom casual e descontraído, como numa conversa com um amigo próximo. Simplifique frases muito formais e use uma linguagem mais leve e natural, sem soar deselegante. Mantenha o significado original da mensagem. Responda apenas com o texto reescrito, sem comentários adicionais.",
              outputMode: "replace_field"
            }
          }
        ]
      },
      {
        id: "rule_seed10",
        enabled: true,
        name: "Corrigir texto",
        event: { type: "typed_text" },
        conditions: [
          { field: "input", operator: "ends_with", value: "@corrigir" }
        ],
        actions: [
          {
            type: "ai",
            config: {
              inputVariable: "input",
              systemInstructions:
                "Corrija a ortografia, a gramática e a pontuação do texto do usuário, mantendo o sentido, o tom e o estilo originais da mensagem. Não reescreva além do necessário para corrigir os erros — preserve a forma como a pessoa se expressa. Responda apenas com o texto corrigido, sem explicações sobre o que foi alterado.",
              outputMode: "replace_field"
            }
          }
        ]
      },
      {
        id: "rule_seed11",
        enabled: true,
        name: "Resumir texto",
        event: { type: "typed_text" },
        conditions: [
          { field: "input", operator: "ends_with", value: "@resumir" }
        ],
        actions: [
          {
            type: "ai",
            config: {
              inputVariable: "input",
              systemInstructions:
                "Resuma o texto do usuário de forma clara e objetiva, mantendo apenas as informações mais importantes. O resumo deve ser significativamente mais curto que o original, preservando o sentido central da mensagem. Responda apenas com o resumo, sem introduções como 'aqui está o resumo' ou comentários adicionais.",
              outputMode: "replace_field"
            }
          }
        ]
      },
      {
        id: "rule_seed12",
        enabled: true,
        name: "Adicionar emojis",
        event: { type: "typed_text" },
        conditions: [
          { field: "input", operator: "ends_with", value: "@emoji" }
        ],
        actions: [
          {
            type: "ai",
            config: {
              inputVariable: "input",
              systemInstructions:
                "Reescreva o texto do usuário adicionando emojis relevantes e adequados ao contexto, de forma natural e sem exagero. Não altere o conteúdo ou o significado da mensagem original — apenas insira emojis nos pontos em que fizer sentido para deixar o texto mais expressivo. Responda apenas com o texto com os emojis adicionados.",
              outputMode: "replace_field"
            }
          }
        ]
      }
    ],
    app: [],
    notification: [
      {
        id: "rule_seed3",
        enabled: false,
        name: "Alerta de promoção",
        event: { type: "notification_received" },
        conditions: [
          { field: "body", operator: "contains", value: "promoção" }
        ],
        actions: [
          { type: "run_task", config: { task: "TK_DismissNotification" } }
        ]
      }
    ],
    clipboard: []
  },
  settings: {
    theme: "dark",
    language: "pt",
    ruleViewMode: "grouped",
    gemini: GeminiKeys.normalizeSettings(null, Registry.DEFAULT_GEMINI_MODEL),
    fileLoggingEnabled: false
  }
};

function normalizeConfig(config) {
  const normalized = Utils.deepClone(config || {});
  if (!normalized.providers || typeof normalized.providers !== "object") {
    normalized.providers = {};
  }
  Object.keys(Registry.PROVIDER_REGISTRY).forEach(id => {
    if (
      !normalized.providers[id] ||
      typeof normalized.providers[id] !== "object"
    ) {
      normalized.providers[id] = { enabled: false };
    }
  });
  if (
    !normalized.rules_by_provider ||
    typeof normalized.rules_by_provider !== "object"
  ) {
    normalized.rules_by_provider = {};
  }
  Object.keys(Registry.PROVIDER_REGISTRY).forEach(id => {
    if (!Array.isArray(normalized.rules_by_provider[id])) {
      normalized.rules_by_provider[id] = [];
    }
  });
  if (!normalized.settings || typeof normalized.settings !== "object") {
    normalized.settings = Utils.deepClone(DEFAULT_CONFIG.settings);
  }
  normalized.settings.gemini = GeminiKeys.normalizeSettings(
    normalized.settings.gemini,
    Registry.DEFAULT_GEMINI_MODEL
  );
  if (!normalized.stats || typeof normalized.stats !== "object") {
    normalized.stats = { rulesExecutedCount: 0 };
  }
  return normalized;
}

function cloneProviders(providers) {
  return Utils.deepClone(providers || {});
}

function providersEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

const state = {
  monitorActive: false,
  monitorStartedAt: null,
  clipboardOverlayPermission: true,
  busyProviderIds: new Set(),
  config: {
    providers: {},
    rules_by_provider: {},
    settings: {
      theme: "dark",
      language: "pt",
      ruleViewMode: "grouped",
      gemini: GeminiKeys.normalizeSettings(null, Registry.DEFAULT_GEMINI_MODEL),
      fileLoggingEnabled: false
    }
  }
};

function getConfig() {
  return state.config;
}

function getSettings() {
  return state.config.settings || DEFAULT_CONFIG.settings;
}

function getMonitorActive() {
  return state.monitorActive;
}

function getMonitorStartedAt() {
  return state.monitorStartedAt;
}

function getClipboardOverlayPermission() {
  return state.clipboardOverlayPermission;
}

function isProviderBusy(id) {
  return state.busyProviderIds.has(id);
}

function setProviderBusy(id) {
  state.busyProviderIds.add(id);
}

function clearProviderBusy(id) {
  state.busyProviderIds.delete(id);
}

function getAllRules() {
  const grouped = (state.config && state.config.rules_by_provider) || {};
  const result = [];
  Object.keys(Registry.PROVIDER_REGISTRY).forEach(providerId => {
    (grouped[providerId] || []).forEach(rule => {
      result.push(Object.assign({}, rule, { providerId }));
    });
  });
  return result;
}

function findRuleLocation(id) {
  const grouped = (state.config && state.config.rules_by_provider) || {};
  for (const providerId of Object.keys(Registry.PROVIDER_REGISTRY)) {
    const arr = grouped[providerId] || [];
    const index = arr.findIndex(r => r.id === id);
    if (index !== -1) return { providerId, index, arr, rule: arr[index] };
  }
  return null;
}

let mutationQueue = Promise.resolve();

function mutateConfig(mutateFn, successMessage, onSuccess) {
  const task = mutationQueue.then(() =>
    runMutation(mutateFn, successMessage, onSuccess)
  );
  mutationQueue = task.catch(() => {});
  return task;
}

async function runMutation(mutateFn, successMessage, onSuccess) {
  const beforeProviders = cloneProviders(state.config.providers);
  const backup = Utils.deepClone(state.config);

  let mutationResult;
  try {
    mutationResult = mutateFn();
  } catch (error) {
    Toast.show(error.message, true);
    EventBus.emit("appstate:changed", { full: true });
    return { ok: false, error: error.message };
  }

  const providersChanged = !providersEqual(
    beforeProviders,
    state.config.providers
  );
  const response = await Environment.runAction("save_config", {
    config: state.config,
    providersChanged
  });

  if (response.ok === false) {
    state.config = backup;
  }
  if (typeof response.monitorActive === "boolean") {
    state.monitorActive = response.monitorActive;
  }
  if (Object.prototype.hasOwnProperty.call(response, "monitorStartedAt")) {
    state.monitorStartedAt = response.monitorStartedAt || null;
  }

  if (response.ok === false || !onSuccess) {
    EventBus.emit("appstate:changed", { full: true });
  } else {
    onSuccess(mutationResult);
    EventBus.emit("appstate:changed", { full: false });
  }

  const feedback =
    response.error ||
    (response.ok !== false
      ? successMessage || response.message
      : response.message);
  if (feedback) Toast.show(feedback, response.ok === false);

  return response;
}

async function performAction(action, payload) {
  const response = await Environment.runAction(action, payload || {});
  if (typeof response.monitorActive === "boolean") {
    state.monitorActive = response.monitorActive;
  }
  if (Object.prototype.hasOwnProperty.call(response, "monitorStartedAt")) {
    state.monitorStartedAt = response.monitorStartedAt || null;
  }
  EventBus.emit("appstate:changed", { full: true });

  const feedback = response.error || response.message;
  if (feedback) Toast.show(feedback, response.ok === false);

  return response;
}

async function refreshGeminiRuntime() {
  const status = await Environment.runAction("get_status", {});
  const settings = status && status.config && status.config.settings;
  if (status.ok === false || !settings) return;
  state.config.settings.gemini = GeminiKeys.normalizeSettings(
    settings.gemini,
    Registry.DEFAULT_GEMINI_MODEL
  );
  EventBus.emit("appstate:changed", { full: false });
}

async function load() {
  const status = await Environment.runAction("get_status", {});
  if (status.ok === false) {
    return { hardFail: true, error: status.error || "Falha ao carregar status" };
  }

  state.monitorActive = !!status.monitorActive;
  state.monitorStartedAt = status.monitorStartedAt || null;
  state.clipboardOverlayPermission = status.clipboardOverlayPermission !== false;

  if (status.config) {
    state.config = normalizeConfig(status.config);
    return {};
  }

  state.config = normalizeConfig(DEFAULT_CONFIG);
  const saveResponse = await Environment.runAction("save_config", {
    config: state.config,
    providersChanged: true
  });
  if (saveResponse.ok === false) {
    return { error: saveResponse.error || "Falha ao salvar configuração padrão" };
  }
  return {};
}

function importConfig(parsed) {
  return mutateConfig(() => {
    state.config = normalizeConfig({
      providers: parsed.providers,
      rules_by_provider: parsed.rules_by_provider,
      settings: parsed.settings || Utils.deepClone(DEFAULT_CONFIG.settings)
    });
  }, "Configuração importada");
}

export default {
  DEFAULT_CONFIG,
  normalizeConfig,
  getConfig,
  getSettings,
  getMonitorActive,
  getMonitorStartedAt,
  getClipboardOverlayPermission,
  isProviderBusy,
  setProviderBusy,
  clearProviderBusy,
  getAllRules,
  findRuleLocation,
  mutateConfig,
  performAction,
  importConfig,
  refreshGeminiRuntime,
  load
};
