const TEXT_OPERATORS = ["match", "contains", "starts_with", "ends_with", "regex"];
const PACKAGE_OPERATORS = ["match", "contains", "starts_with", "regex"];

const CONDITION_OPERATOR_SYMBOLS = {
  match: "=",
  contains: "~",
  starts_with: "^",
  ends_with: "$",
  regex: "®"
};

const PROVIDER_REGISTRY = {
  keyboard: {
    icon: "keyboard",
    events: {
      typed_text: {
        matchField: "input",
        fieldOperators: { input: ["ends_with"], app_package: PACKAGE_OPERATORS },
        conditionFields: ["input", "app_package", "app_name"],
        lockedCondition: true,
        variables: ["trigger", "input", "app_package", "app_name"]
      }
    }
  },
  app: {
    icon: "app",
    events: {
      app_opened: {
        matchField: "app_package",
        fieldOperators: { app_package: PACKAGE_OPERATORS },
        lockedCondition: false,
        variables: ["app_package", "app_name"]
      }
    }
  },
  notification: {
    icon: "bell",
    events: {
      notification_received: {
        matchField: "body",
        fieldOperators: { app_package: PACKAGE_OPERATORS },
        lockedCondition: false,
        variables: ["app_package", "app_name", "title", "body", "full_text"]
      }
    }
  },
  clipboard: {
    icon: "clipboard",
    events: {
      clipboard_changed: {
        matchField: "text",
        fieldOperators: { app_package: PACKAGE_OPERATORS },
        lockedCondition: false,
        variables: ["app_package", "app_name", "text"]
      }
    }
  }
};

const PROVIDER_IDS = Object.keys(PROVIDER_REGISTRY);

const EVENTS = Object.assign({}, ...PROVIDER_IDS.map(id => PROVIDER_REGISTRY[id].events));

function eventsOfProvider(providerId) {
  return Object.keys(PROVIDER_REGISTRY[providerId].events);
}

function eventDef(eventType) {
  return EVENTS[eventType] || null;
}

function allowedOperatorsForEvent(eventType, field) {
  return eventDef(eventType).fieldOperators[field] || TEXT_OPERATORS;
}

function isLockedConditionEvent(eventType) {
  return eventDef(eventType).lockedCondition;
}

function variablesOfEvent(eventType) {
  return eventDef(eventType).variables;
}

function conditionFieldsOfEvent(eventType) {
  const def = eventDef(eventType);
  return def.conditionFields || def.variables;
}

function defaultConditionField(eventType) {
  return eventDef(eventType).matchField;
}

function processorDefaults(eventType) {
  const locked = isLockedConditionEvent(eventType);
  return {
    inputVariable: defaultConditionField(eventType),
    outputMode: locked ? "replace_field" : "expose_variable"
  };
}

const ACTION_REGISTRY = {
  text_replacer: {
    icon: "type",
    defaultConfig: () => ({ text: "" }),
    compatibleWith: isLockedConditionEvent
  },
  clipboard: {
    icon: "clipboard",
    defaultConfig: () => ({ text: "" })
  },
  run_task: {
    icon: "play",
    defaultConfig: () => ({ task: "", par1: "", par2: "" })
  },
  open_url: {
    icon: "link",
    defaultConfig: () => ({ url: "" })
  },
  notification: {
    icon: "bell",
    defaultConfig: () => ({ title: "", body: "" })
  },
  search: {
    icon: "search",
    defaultConfig: () => ({ engine: "google", query: "{input}" })
  },
  open_app: {
    icon: "app",
    defaultConfig: () => ({ package: "" })
  },
  ai: {
    icon: "sparkles",
    producesVariable: "ai_result",
    defaultConfig: eventType => ({ systemInstructions: "", ...processorDefaults(eventType) })
  },
  translate: {
    icon: "languages",
    producesVariable: "translate_result",
    defaultConfig: eventType => ({ language: "en", ...processorDefaults(eventType) })
  }
};

function allowedActionTypesForEvent(eventType) {
  return Object.keys(ACTION_REGISTRY).filter(type => {
    const { compatibleWith } = ACTION_REGISTRY[type];
    return !compatibleWith || compatibleWith(eventType);
  });
}

function defaultActionConfig(actionType, eventType) {
  const meta = ACTION_REGISTRY[actionType];
  return meta ? meta.defaultConfig(eventType) : {};
}

function outputModeIds(eventType) {
  return isLockedConditionEvent(eventType)
    ? ["replace_field", "expose_variable"]
    : ["expose_variable"];
}

function availableVariablesAt(draft, actionIndex) {
  const produced = draft.actions
    .slice(0, actionIndex)
    .map(action => ACTION_REGISTRY[action.type]?.producesVariable)
    .filter(Boolean);
  return [...new Set([...variablesOfEvent(draft.event.type), ...produced])];
}

const SEARCH_ENGINES = ["google", "bing", "duckduckgo", "youtube"];

const LANGUAGES = ["en", "es", "fr", "de", "it", "pt"];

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
  CONDITION_OPERATOR_SYMBOLS,
  PROVIDER_REGISTRY,
  PROVIDER_IDS,
  ACTION_REGISTRY,
  SEARCH_ENGINES,
  LANGUAGES,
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
