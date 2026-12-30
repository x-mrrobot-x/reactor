const CONDITION_OPERATORS = {
  match: "Igual a",
  contains: "Contém",
  starts_with: "Começa com",
  ends_with: "Termina com",
  regex: "Regex"
};

const CONDITION_OPERATOR_SYMBOLS = {
  match: "=",
  contains: "~",
  starts_with: "^",
  ends_with: "$",
  regex: "®"
};

const PROVIDER_REGISTRY = {
  keyboard: {
    name: "Keyboard",
    description: "Eventos relacionados à digitação",
    icon: "keyboard",
    events: {
      typed_text: {
        label: "Texto digitado",
        matchField: "input",
        allowedOperators: [
          "match",
          "contains",
          "starts_with",
          "ends_with",
          "regex"
        ],
        fieldOperatorOverrides: {
          input: ["ends_with"],
          app_package: ["match", "contains", "starts_with", "regex"]
        },
        conditionFields: ["input", "app_package", "app_name"],
        lockedCondition: true,
        variables: [
          { key: "trigger", label: "Gatilho", example: "@pix" },
          {
            key: "input",
            label: "Texto Digitado",
            example: "Pode me mandar a chave "
          },
          {
            key: "app_package",
            label: "Pacote do App",
            example: "com.whatsapp"
          },
          {
            key: "app_name",
            label: "Nome do App",
            example: "WhatsApp"
          }
        ]
      }
    }
  },
  app: {
    name: "App",
    description: "Eventos relacionados aos aplicativos",
    icon: "app",
    events: {
      app_opened: {
        label: "Aplicativo aberto",
        matchField: "app_package",
        allowedOperators: [
          "match",
          "contains",
          "starts_with",
          "ends_with",
          "regex"
        ],
        fieldOperatorOverrides: {
          app_package: ["match", "contains", "starts_with", "regex"]
        },
        lockedCondition: false,
        variables: [
          {
            key: "app_package",
            label: "Pacote do App",
            example: "com.whatsapp"
          },
          {
            key: "app_name",
            label: "Nome do App",
            example: "WhatsApp"
          }
        ]
      }
    }
  },
  notification: {
    name: "Notification",
    description: "Eventos de notificações",
    icon: "bell",
    events: {
      notification_received: {
        label: "Notificação recebida",
        matchField: "body",
        allowedOperators: [
          "match",
          "contains",
          "starts_with",
          "ends_with",
          "regex"
        ],
        fieldOperatorOverrides: {
          app_package: ["match", "contains", "starts_with", "regex"]
        },
        lockedCondition: false,
        variables: [
          {
            key: "app_package",
            label: "Pacote do App",
            example: "com.whatsapp"
          },
          {
            key: "app_name",
            label: "Nome do App",
            example: "WhatsApp"
          },
          {
            key: "title",
            label: "Título da Notificação",
            example: "João Silva"
          },
          {
            key: "body",
            label: "Corpo da Notificação",
            example: "Chegou o Pix?"
          },
          {
            key: "full_text",
            label: "Título + Corpo",
            example: "João Silva Chegou o Pix?"
          }
        ]
      }
    }
  },
  clipboard: {
    name: "Clipboard",
    description: "Monitoramento da área de transferência",
    icon: "clipboard",
    events: {
      clipboard_changed: {
        label: "Clipboard alterado",
        matchField: "text",
        allowedOperators: [
          "match",
          "contains",
          "starts_with",
          "ends_with",
          "regex"
        ],
        fieldOperatorOverrides: {
          app_package: ["match", "contains", "starts_with", "regex"]
        },
        lockedCondition: false,
        variables: [
          {
            key: "app_package",
            label: "Pacote do App",
            example: "com.whatsapp"
          },
          {
            key: "app_name",
            label: "Nome do App",
            example: "WhatsApp"
          },
          { key: "text", label: "Conteúdo Copiado", example: "https://..." }
        ]
      }
    }
  }
};

function eventsOfProvider(providerId) {
  return Object.keys(PROVIDER_REGISTRY[providerId].events);
}

function eventDef(eventType) {
  for (const p of Object.keys(PROVIDER_REGISTRY)) {
    if (PROVIDER_REGISTRY[p].events[eventType])
      return PROVIDER_REGISTRY[p].events[eventType];
  }
  return null;
}

function allowedOperatorsForEvent(eventType, field) {
  const def = eventDef(eventType);
  if (
    field &&
    def.fieldOperatorOverrides &&
    def.fieldOperatorOverrides[field]
  ) {
    return def.fieldOperatorOverrides[field];
  }
  return def.allowedOperators;
}

function isLockedConditionEvent(eventType) {
  return !!eventDef(eventType).lockedCondition;
}

function variablesOfEvent(eventType) {
  return eventDef(eventType).variables || [];
}

function conditionFieldsOfEvent(eventType) {
  const def = eventDef(eventType);
  const all = variablesOfEvent(eventType);
  if (!def.conditionFields) return all;
  return def.conditionFields
    .map(key => all.find(v => v.key === key))
    .filter(Boolean);
}

function defaultConditionField(eventType) {
  const def = eventDef(eventType);
  return (
    def.matchField || (conditionFieldsOfEvent(eventType)[0] || {}).key || ""
  );
}

const ACTION_REGISTRY = {
  text_replacer: {
    label: "Text Replacer",
    archetype: "template",
    templateFields: ["text"],
    defaultConfig: () => ({ text: "" }),
    compatibleWith: eventType => eventDef(eventType).lockedCondition === true
  },
  clipboard: {
    label: "Definir Clipboard",
    archetype: "template",
    templateFields: ["text"],
    defaultConfig: () => ({ text: "" })
  },
  run_task: {
    label: "Executar Tarefa",
    archetype: "template",
    templateFields: ["par1", "par2"],
    defaultConfig: () => ({ task: "", par1: "", par2: "" })
  },
  open_url: {
    label: "Abrir URL",
    archetype: "template",
    templateFields: ["url"],
    defaultConfig: () => ({ url: "" })
  },
  notification: {
    label: "Criar Notificação",
    archetype: "template",
    templateFields: ["title", "body"],
    defaultConfig: () => ({ title: "", body: "" })
  },
  search: {
    label: "Pesquisar",
    archetype: "template",
    templateFields: ["query"],
    defaultConfig: () => ({ engine: "google", query: "{input}" })
  },
  open_app: {
    label: "Abrir App",
    archetype: "selector",
    defaultConfig: () => ({ package: "" })
  },
  ai: {
    label: "Processar com IA",
    archetype: "processor",
    producesVariable: "ai_result",
    defaultConfig: eventType => ({
      inputVariable: eventDef(eventType).lockedCondition
        ? "input"
        : defaultConditionField(eventType),
      systemInstructions: "",
      outputMode: eventDef(eventType).lockedCondition
        ? "replace_field"
        : "expose_variable"
    })
  },
  translate: {
    label: "Traduzir",
    archetype: "processor",
    producesVariable: "translate_result",
    defaultConfig: eventType => ({
      inputVariable: eventDef(eventType).lockedCondition
        ? "input"
        : defaultConditionField(eventType),
      language: "en",
      outputMode: eventDef(eventType).lockedCondition
        ? "replace_field"
        : "expose_variable"
    })
  }
};

function allowedActionTypesForEvent(eventType) {
  return Object.keys(ACTION_REGISTRY).filter(type => {
    const meta = ACTION_REGISTRY[type];
    return meta.compatibleWith ? meta.compatibleWith(eventType) : true;
  });
}

function defaultActionConfig(actionType, eventType) {
  const meta = ACTION_REGISTRY[actionType];
  if (!meta) return {};
  return meta.defaultConfig(eventType);
}

function outputModeIds(eventType) {
  const ids = [];
  if (isLockedConditionEvent(eventType)) ids.push("replace_field");
  ids.push("expose_variable");
  return ids;
}

function availableVariablesAt(draft, actionIndex) {
  const vars = variablesOfEvent(draft.event.type).slice();
  const limit = Math.min(actionIndex, draft.actions.length);
  for (let i = 0; i < limit; i++) {
    const prevAction = draft.actions[i];
    const meta = ACTION_REGISTRY[prevAction.type];
    if (meta && meta.archetype === "processor") {
      vars.push({
        key: meta.producesVariable
      });
    }
  }
  return vars;
}

const SEARCH_ENGINES = [
  ["google", "Google"],
  ["bing", "Bing"],
  ["duckduckgo", "DuckDuckGo"],
  ["youtube", "YouTube"]
];

const LANG_OPTIONS = [
  ["en", "Inglês"],
  ["es", "Espanhol"],
  ["fr", "Francês"],
  ["de", "Alemão"],
  ["it", "Italiano"],
  ["pt", "Português"]
];

const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";

const GEMINI_MODEL_OPTIONS = [
  ["gemini-4-argon", "Gemini 4 Argon"],
  ["gemini-3.8-flash", "Gemini 3.8 Flash"],
  ["gemini-3.6-flash", "Gemini 3.6 Flash"],
  ["gemini-3.5-flash-lite", "Gemini 3.5 Flash-Lite"],
  ["gemini-3.1-pro-preview", "Gemini 3.1 Pro (preview)"],
  ["gemini-3.1-flash-lite", "Gemini 3.1 Flash-Lite"],
  ["gemini-3-flash-preview", "Gemini 3 Flash (preview)"],
  ["gemini-2.5-pro", "Gemini 2.5 Pro"],
  ["gemini-2.5-flash", "Gemini 2.5 Flash"],
  ["gemini-2.5-flash-lite", "Gemini 2.5 Flash-Lite"]
];

export default {
  CONDITION_OPERATORS,
  CONDITION_OPERATOR_SYMBOLS,
  PROVIDER_REGISTRY,
  ACTION_REGISTRY,
  SEARCH_ENGINES,
  LANG_OPTIONS,
  GEMINI_MODEL_OPTIONS,
  DEFAULT_GEMINI_MODEL,
  eventsOfProvider,
  eventDef,
  allowedOperatorsForEvent,
  isLockedConditionEvent,
  variablesOfEvent,
  conditionFieldsOfEvent,
  defaultConditionField,
  allowedActionTypesForEvent,
  defaultActionConfig,
  outputModeIds,
  availableVariablesAt
};
